import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

// El escáner incluye el lector de QR: se descarga solo al abrirlo.
const EscanearQR = lazy(() => import('@/features/consumidor/EscanearQR').then((m) => ({ default: m.EscanearQR })));
const cargando = <p className="loading-line"><span className="spinner spinner--dark" aria-hidden="true" /> Cargando…</p>;
import { appConfig } from '@/config/appConfig';
import { RegistroProvider } from '@/features/registro/store';
import { StepsLayout } from '@/features/registro/StepsLayout';
import { Inicio } from '@/features/registro/steps/Inicio';
import { PasoPersonal } from '@/features/registro/steps/PasoPersonal';
import { PasoComercial } from '@/features/registro/steps/PasoComercial';
import { PasoUbicacion } from '@/features/registro/steps/PasoUbicacion';
import { PasoCarnet } from '@/features/registro/steps/PasoCarnet';
import { PasoConfirmacion } from '@/features/registro/steps/PasoConfirmacion';
import { EstadoSolicitud } from '@/features/registro/status/EstadoSolicitud';
import { AppShell } from './AppShell';
import { PlaceholderPage } from './PlaceholderPage';
import { DevComponentes } from './DevComponentes';
import { SessionProvider, RequireRole } from '@/features/auth/session';
import { Home } from '@/features/home/Home';
import { VendorGateway } from '@/features/vendedores/VendorGateway';
import { VendorPanel } from '@/features/vendedores/VendorPanel';
import { ConsumerLayout } from '@/features/consumidor/ConsumerLayout';
import { ExplorarInicio } from '@/features/consumidor/ExplorarInicio';

import { MapaMalecon } from '@/features/consumidor/MapaMalecon';
import { LoginPage } from '@/features/auth/LoginPage';
import { CrearCuentaPage } from '@/features/auth/CrearCuentaPage';
import { RecuperarPage } from '@/features/auth/RecuperarPage';
import { CompletarPerfilPage } from '@/features/auth/CompletarPerfilPage';
import { CuentaPage } from '@/features/auth/CuentaPage';
import { PerfilVendedor } from '@/features/consumidor/PerfilVendedor';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      {/* Consumidores: acceso libre, sin sesión */}
      <Route path="/explorar" element={<ConsumerLayout />}>
        <Route index element={<ExplorarInicio />} />
        <Route path="escanear" element={<Suspense fallback={cargando}><EscanearQR /></Suspense>} />
        <Route path="mapa" element={<MapaMalecon />} />
        <Route path="vendedor/:id" element={<PerfilVendedor />} />
      </Route>

      {/* Vendedores: registro abierto; panel solo con sesión de rol vendedor */}
      <Route element={<AppShell />}>
        <Route path="/vendedores" element={<VendorGateway />} />
        <Route
          path="/vendedor/panel"
          element={
            <RequireRole rol="vendedor" redirect="/vendedores">
              <VendorPanel />
            </RequireRole>
          }
        />
        <Route path="/registro" element={<Inicio />} />
        <Route element={<StepsLayout />}>
          <Route path="/registro/personal" element={<PasoPersonal />} />
          <Route path="/registro/comercial" element={<PasoComercial />} />
          <Route path="/registro/ubicacion" element={<PasoUbicacion />} />
          <Route path="/registro/carnet" element={<PasoCarnet />} />
          <Route path="/registro/confirmacion" element={<PasoConfirmacion />} />
        </Route>
        <Route path="/registro/estado" element={<EstadoSolicitud />} />
        <Route path="/iniciar-sesion" element={<LoginPage />} />
        <Route path="/crear-cuenta" element={<CrearCuentaPage />} />
        <Route path="/recuperar-contrasena" element={<RecuperarPage />} />
        <Route path="/completar-perfil" element={<CompletarPerfilPage />} />
        <Route
          path="/cuenta"
          element={
            <RequireRole rol="cualquiera" redirect="/iniciar-sesion">
              <CuentaPage />
            </RequireRole>
          }
        />
        <Route path="/legal/terminos" element={<PlaceholderPage kind="terminos" />} />
        <Route path="/legal/datos" element={<PlaceholderPage kind="datos" />} />
        <Route path="/ayuda" element={<PlaceholderPage kind="ayuda" />} />
        {appConfig.showDevTools && <Route path="/dev/componentes" element={<DevComponentes />} />}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <SessionProvider>
      <RegistroProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </RegistroProvider>
    </SessionProvider>
  );
}
