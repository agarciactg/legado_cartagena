import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EvaChat } from './EvaChat';
import { EvaError, EvaHttp, EvaNoConfigurada, recortarHistorial, type EvaService, type MensajeEva } from '@/services/eva';

/** Respuesta HTTP en streaming a partir de trozos de texto (cortados donde se quiera). */
function respuestaStream(trozos: string[], init: ResponseInit = { status: 200 }) {
  const cuerpo = new ReadableStream<Uint8Array>({
    start(c) {
      const enc = new TextEncoder();
      trozos.forEach((t) => c.enqueue(enc.encode(t)));
      c.close();
    },
  });
  return new Response(cuerpo, init);
}

const pregunta: MensajeEva[] = [{ rol: 'usuario', texto: '¿Qué playa me recomiendas?' }];

describe('Cliente de Eva (EvaHttp)', () => {
  it('lee el NDJSON aunque las líneas lleguen partidas y envía solo el historial', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      respuestaStream(['{"tipo":"texto","texto":"Te recomiendo "}\n{"tipo":"tex', 'to","texto":"La Boquilla."}\n', '{"tipo":"fin","cortado":false}\n']),
    );
    const eva = new EvaHttp('https://ejemplo.test/eva', fetcher);
    const recibido: string[] = [];
    const fin = await eva.preguntar(pregunta, (f) => recibido.push(f));
    expect(recibido.join('')).toBe('Te recomiendo La Boquilla.');
    expect(fin).toEqual({ cortado: false });
    const [url, opciones] = fetcher.mock.calls[0];
    expect(url).toBe('https://ejemplo.test/eva');
    expect(JSON.parse(opciones.body)).toEqual({ mensajes: pregunta });
  });

  it('traduce los errores del servidor y de red', async () => {
    const conError = new EvaHttp('u', vi.fn().mockResolvedValue(respuestaStream(['{"tipo":"texto","texto":"Hola"}\n{"tipo":"error","codigo":"rechazo"}\n'])));
    await expect(conError.preguntar(pregunta, () => {})).rejects.toMatchObject({ codigo: 'rechazo' });

    const limite = new EvaHttp('u', vi.fn().mockResolvedValue(new Response('{"codigo":"limite"}', { status: 429 })));
    await expect(limite.preguntar(pregunta, () => {})).rejects.toMatchObject({ codigo: 'limite' });

    const sinClave = new EvaHttp('u', vi.fn().mockResolvedValue(new Response('{"codigo":"no-configurada"}', { status: 503 })));
    await expect(sinClave.preguntar(pregunta, () => {})).rejects.toMatchObject({ codigo: 'no-configurada' });

    const red = new EvaHttp('u', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(red.preguntar(pregunta, () => {})).rejects.toMatchObject({ codigo: 'red' });

    // Sin evento final, la respuesta no se da por completa.
    const cortada = new EvaHttp('u', vi.fn().mockResolvedValue(respuestaStream(['{"tipo":"texto","texto":"Hola"}\n'])));
    await expect(cortada.preguntar(pregunta, () => {})).rejects.toMatchObject({ codigo: 'red' });
  });

  it('recorta el historial y siempre empieza por el usuario', () => {
    const largo: MensajeEva[] = Array.from({ length: 21 }, (_, i) => ({ rol: i % 2 ? 'eva' : 'usuario', texto: String(i) }));
    const r = recortarHistorial(largo);
    expect(r.length).toBeLessThanOrEqual(16);
    expect(r[0].rol).toBe('usuario');
    expect(r[r.length - 1].texto).toBe('20');
  });
});

function servicioFalso(impl: EvaService['preguntar']): EvaService {
  return { configurada: true, preguntar: vi.fn(impl) };
}

describe('Chat de Eva', () => {
  it('abre el diálogo, responde en streaming y conserva el turno', async () => {
    const user = userEvent.setup();
    const servicio = servicioFalso(async (_h, alRecibir) => {
      alRecibir('Prueba la ');
      alRecibir('arepa de huevo.');
      return { cortado: false };
    });
    render(<EvaChat variante="home" servicio={servicio} />);

    await user.click(screen.getByRole('button', { name: /Pregúntale a Eva/ }));
    const dialogo = screen.getByRole('dialog', { name: 'Eva' });
    expect(dialogo).toBeInTheDocument();
    expect(screen.getByLabelText('Escribe tu pregunta para Eva')).toHaveFocus();

    await user.click(screen.getByRole('button', { name: '¿Qué comida típica debo probar?' }));
    expect(await screen.findByText('Prueba la arepa de huevo.')).toBeInTheDocument();
    expect(servicio.preguntar).toHaveBeenCalledWith([{ rol: 'usuario', texto: '¿Qué comida típica debo probar?' }], expect.any(Function), expect.any(AbortSignal), expect.any(String));

    await user.type(screen.getByLabelText('Escribe tu pregunta para Eva'), '¿Y de postre?{Enter}');
    await waitFor(() => expect(servicio.preguntar).toHaveBeenCalledTimes(2));
    expect(vi.mocked(servicio.preguntar).mock.calls[1][0]).toEqual([
      { rol: 'usuario', texto: '¿Qué comida típica debo probar?' },
      { rol: 'eva', texto: 'Prueba la arepa de huevo.' },
      { rol: 'usuario', texto: '¿Y de postre?' },
    ]);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pregúntale a Eva/ })).toHaveFocus();
  });

  it('si falla, no muestra la respuesta parcial y permite reintentar', async () => {
    const user = userEvent.setup();
    let intentos = 0;
    const servicio = servicioFalso(async (_h, alRecibir) => {
      intentos++;
      if (intentos === 1) {
        alRecibir('Respuesta a med');
        throw new EvaError('red');
      }
      alRecibir('Respuesta completa.');
      return { cortado: false };
    });
    render(<EvaChat servicio={servicio} />);
    await user.click(screen.getByRole('button', { name: /Pregúntale a Eva/ }));
    await user.type(screen.getByLabelText('Escribe tu pregunta para Eva'), 'Hola{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent('No pude conectar con Eva');
    expect(screen.queryByText('Respuesta a med')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByText('Respuesta completa.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sin servicio configurado lo dice y no permite escribir', async () => {
    const user = userEvent.setup();
    render(<EvaChat servicio={new EvaNoConfigurada()} />);
    await user.click(screen.getByRole('button', { name: /Pregúntale a Eva/ }));
    expect(screen.getByRole('note')).toHaveTextContent('Eva aún no está conectada');
    expect(screen.getByLabelText('Escribe tu pregunta para Eva')).toBeDisabled();
    expect(screen.queryByRole('group', { name: 'Preguntas sugeridas' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar chat' })).toHaveFocus();
  });
});
