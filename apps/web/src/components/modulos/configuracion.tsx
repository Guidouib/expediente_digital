'use client';

import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  FileSignature,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Monitor,
  Moon,
  PenLine,
  Smartphone,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PageHero } from '@/components/ui/page-hero';
import { Switch } from '@/components/ui/switch';
import type { TipoNotificacion } from '@/lib/notificaciones';
import {
  COLEGIOS,
  aplicarTema,
  guardarPerfil,
  guardarPreferenciasNotificacion,
  guardarPreferenciasSistema,
  iniciales,
  reducirImagen,
  usePerfil,
  usePreferenciasNotificacion,
  usePreferenciasSistema,
  type Canal,
  type Perfil,
  type Tema,
  type VistaInicio,
} from '@/lib/preferencias';
import { ui } from '@/lib/ui';
import { cn } from '@/lib/utils';

type Seccion = 'perfil' | 'notificaciones' | 'seguridad' | 'preferencias';

const SECCIONES: { id: Seccion; label: string; descripcion: string; icon: typeof UserRound }[] = [
  { id: 'perfil', label: 'Perfil de usuario', descripcion: 'Datos personales y firma', icon: UserRound },
  { id: 'notificaciones', label: 'Notificaciones', descripcion: 'Alertas por canal', icon: Bell },
  { id: 'seguridad', label: 'Seguridad', descripcion: 'Contraseña, 2FA y sesiones', icon: Lock },
  { id: 'preferencias', label: 'Preferencias', descripcion: 'Tema y vista de inicio', icon: SlidersHorizontal },
];

export function Configuracion() {
  const [seccion, setSeccion] = useState<Seccion>('perfil');

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHero
        eyebrow="Cuenta"
        titulo="Configuración"
        descripcion="Ajustes de su perfil, alertas, seguridad y preferencias. En este entorno de demostración se guardan solo en este navegador."
      />

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Secciones de configuración" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm lg:flex-col" role="tablist">
            {SECCIONES.map((s) => (
              <li key={s.id} className="shrink-0">
                <button
                  type="button"
                  role="tab"
                  aria-selected={seccion === s.id}
                  onClick={() => setSeccion(s.id)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition',
                    seccion === s.id ? 'bg-sello-700 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  <s.icon className={cn('size-[18px] shrink-0', seccion === s.id ? 'text-white' : 'text-slate-500')} aria-hidden />
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-sm font-semibold">{s.label}</span>
                    <span className={cn('hidden text-xs lg:block', seccion === s.id ? 'text-white/75' : 'text-slate-500')}>{s.descripcion}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <motion.div key={seccion} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} role="tabpanel" className="min-w-0">
          {seccion === 'perfil' && <SeccionPerfil />}
          {seccion === 'notificaciones' && <SeccionNotificaciones />}
          {seccion === 'seguridad' && <SeccionSeguridad />}
          {seccion === 'preferencias' && <SeccionPreferencias />}
        </motion.div>
      </div>
    </div>
  );
}

// ───────────────────────── Comunes ─────────────────────────

function Panel({ titulo, descripcion, children, pie }: { titulo: string; descripcion: string; children: React.ReactNode; pie?: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <h2 className={ui.cardTitle}>{titulo}</h2>
        <p className={ui.cardSubtitle}>{descripcion}</p>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
      {pie && <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">{pie}</div>}
    </section>
  );
}

function Campo({ id, label, ayuda, error, children }: { id: string; label: string; ayuda?: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : ayuda ? <p className="mt-1 text-xs text-slate-500">{ayuda}</p> : null}
    </div>
  );
}

function AvisoGuardado({ visible, texto = 'Cambios guardados' }: { visible: boolean; texto?: string }) {
  return (
    <span aria-live="polite" className={cn('mr-auto inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 transition-opacity', visible ? 'opacity-100' : 'opacity-0')}>
      <CheckCircle2 className="size-4" aria-hidden /> {texto}
    </span>
  );
}

// ───────────────────────── Perfil ─────────────────────────

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function SeccionPerfil() {
  const ids = useId();
  const guardado = usePerfil();
  const [form, setForm] = useState<Perfil>(guardado);
  const [ok, setOk] = useState(false);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const fotoRef = useRef<HTMLInputElement>(null);
  const firmaRef = useRef<HTMLInputElement>(null);

  // Si el perfil cambia en otra pestaña, se refleja aquí.
  useEffect(() => setForm(guardado), [guardado]);

  const errores = {
    nombre: form.nombre.trim().length < 3 ? 'Ingrese su nombre completo.' : undefined,
    correo: !CORREO.test(form.correo.trim()) ? 'Ingrese un correo válido.' : undefined,
    telefono: form.telefono && !/^9\d{8}$/.test(form.telefono) ? 'Celular de 9 dígitos que empiece con 9.' : undefined,
    colegiatura: !/^\d{1,6}$/.test(form.colegiatura) ? 'Solo dígitos (hasta 6).' : undefined,
  };
  const valido = !Object.values(errores).some(Boolean);
  const sucio = JSON.stringify(form) !== JSON.stringify(guardado);
  const set = <K extends keyof Perfil>(k: K, v: Perfil[K]) => setForm((f) => ({ ...f, [k]: v }));

  const cargarImagen = async (archivo: File | undefined, campo: 'foto' | 'firma') => {
    if (!archivo) return;
    setErrorImagen(null);
    try {
      set(campo, await reducirImagen(archivo, campo === 'foto' ? 256 : 480, campo === 'foto' ? 'image/jpeg' : 'image/png'));
    } catch (e) {
      setErrorImagen((e as Error).message);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        guardarPerfil({ ...form, nombre: form.nombre.trim(), correo: form.correo.trim() });
        setOk(true);
        setTimeout(() => setOk(false), 2200);
      }}
    >
      <Panel
        titulo="Perfil de usuario"
        descripcion="Así aparece su nombre en la plataforma y en los escritos que firme."
        pie={
          <>
            <AvisoGuardado visible={ok} />
            <button type="button" disabled={!sucio} onClick={() => setForm(guardado)} className={cn(ui.btn, ui.btnSecondary)}>
              Descartar
            </button>
            <button type="submit" disabled={!sucio || !valido} className={cn(ui.btn, ui.btnPrimary)}>
              <Check className="size-4" aria-hidden /> Guardar cambios
            </button>
          </>
        }
      >
        {/* Foto */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
          <div className="relative">
            {form.foto ? (
              // eslint-disable-next-line @next/next/no-img-element -- data URL local
              <img src={form.foto} alt="Foto de perfil" className="size-24 rounded-full object-cover shadow-md ring-4 ring-sello-100" />
            ) : (
              <span className="grid size-24 place-items-center rounded-full bg-sello-700 text-3xl font-bold text-white shadow-md ring-4 ring-sello-100">
                {iniciales(form.nombre)}
              </span>
            )}
            <button
              type="button"
              onClick={() => fotoRef.current?.click()}
              className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full border-2 border-white bg-slate-900 text-white shadow-md hover:bg-slate-700"
              aria-label="Cambiar foto"
            >
              <Camera className="size-4" />
            </button>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Foto de perfil</p>
            <p className="text-sm text-slate-500">JPG o PNG, hasta 5 MB. Se reduce a 256 px.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => fotoRef.current?.click()} className={cn(ui.btn, ui.btnSecondary, ui.btnSm)}>
                <Upload className="size-3.5" aria-hidden /> Subir foto
              </button>
              {form.foto && (
                <button type="button" onClick={() => set('foto', null)} className={cn(ui.btn, ui.btnSm, 'text-red-700 hover:bg-red-50')}>
                  <Trash2 className="size-3.5" aria-hidden /> Quitar
                </button>
              )}
            </div>
          </div>
          <input ref={fotoRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => (cargarImagen(e.target.files?.[0], 'foto'), (e.target.value = ''))} />
        </div>

        {errorImagen && (
          <p className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <AlertTriangle className="size-4" aria-hidden /> {errorImagen}
          </p>
        )}

        {/* Datos */}
        <div className="grid gap-5 pt-6 sm:grid-cols-2">
          <Campo id={`${ids}-nombre`} label="Nombre completo" error={errores.nombre}>
            <input id={`${ids}-nombre`} value={form.nombre} onChange={(e) => set('nombre', e.target.value)} className={ui.input} autoComplete="name" />
          </Campo>
          <Campo id={`${ids}-correo`} label="Correo electrónico" error={errores.correo} ayuda="Recibirá aquí las alertas por email.">
            <input id={`${ids}-correo`} type="email" value={form.correo} onChange={(e) => set('correo', e.target.value)} className={ui.input} autoComplete="email" />
          </Campo>
          <Campo id={`${ids}-tel`} label="Celular" error={errores.telefono} ayuda="Opcional. Necesario para alertas por SMS.">
            <input
              id={`${ids}-tel`}
              inputMode="numeric"
              value={form.telefono}
              onChange={(e) => set('telefono', e.target.value.replace(/\D/g, '').slice(0, 9))}
              placeholder="9XXXXXXXX"
              className={cn(ui.input, 'font-mono')}
              autoComplete="tel"
            />
          </Campo>
          <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
            <Campo id={`${ids}-colegio`} label="Colegio de abogados">
              <select id={`${ids}-colegio`} value={form.colegio} onChange={(e) => set('colegio', e.target.value)} className={cn(ui.select, 'truncate')}>
                {COLEGIOS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Campo>
            <Campo id={`${ids}-reg`} label="N° colegiatura" error={errores.colegiatura}>
              <input
                id={`${ids}-reg`}
                inputMode="numeric"
                value={form.colegiatura}
                onChange={(e) => set('colegiatura', e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={cn(ui.input, 'font-mono')}
              />
            </Campo>
          </div>
        </div>

        {/* Firma */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="grid h-24 w-full place-items-center overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-white sm:w-64">
              {form.firma ? (
                // eslint-disable-next-line @next/next/no-img-element -- data URL local
                <img src={form.firma} alt="Firma digitalizada" className="max-h-20 max-w-full object-contain" />
              ) : (
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  <PenLine className="size-4" aria-hidden /> Sin firma cargada
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                <FileSignature className="size-4 text-sello-700" aria-hidden /> Firma digitalizada
              </p>
              <p className="text-sm text-slate-500">
                Imagen de su firma manuscrita (PNG con fondo transparente o blanco). Para firma digital con certificado (RENIEC/INDECOPI) se
                requiere un token o certificado instalado.
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => firmaRef.current?.click()} className={cn(ui.btn, ui.btnSecondary, ui.btnSm)}>
                  <Upload className="size-3.5" aria-hidden /> {form.firma ? 'Reemplazar' : 'Subir firma'}
                </button>
                {form.firma && (
                  <button type="button" onClick={() => set('firma', null)} className={cn(ui.btn, ui.btnSm, 'text-red-700 hover:bg-red-50')}>
                    <Trash2 className="size-3.5" aria-hidden /> Quitar
                  </button>
                )}
              </div>
            </div>
            <input ref={firmaRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => (cargarImagen(e.target.files?.[0], 'firma'), (e.target.value = ''))} />
          </div>
        </div>
      </Panel>
    </form>
  );
}

// ───────────────────────── Notificaciones ─────────────────────────

const ALERTAS: { id: TipoNotificacion; label: string; descripcion: string; icon: typeof Bell; tono: string }[] = [
  { id: 'observacion', label: 'Alertas de observaciones', descripcion: 'Cuando el juzgado observa un escrito o declara inadmisible una demanda.', icon: AlertTriangle, tono: 'bg-amber-100 text-amber-700' },
  { id: 'resolucion', label: 'Nuevas resoluciones', descripcion: 'Decretos, autos y sentencias recién notificados.', icon: FileSignature, tono: 'bg-indigo-100 text-indigo-700' },
  { id: 'audiencia', label: 'Recordatorio de audiencias', descripcion: 'Aviso de las audiencias programadas en los próximos 30 días.', icon: CalendarClock, tono: 'bg-sky-100 text-sky-700' },
];

const CANALES: { id: Canal; label: string; icon: typeof Mail }[] = [
  { id: 'app', label: 'En la plataforma', icon: Bell },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'sms', label: 'SMS', icon: Smartphone },
];

function SeccionNotificaciones() {
  const prefs = usePreferenciasNotificacion();
  const perfil = usePerfil();
  const [ok, setOk] = useState(false);

  const cambiar = (tipo: TipoNotificacion, canal: Canal, valor: boolean) => {
    guardarPreferenciasNotificacion((p) => ({ ...p, [tipo]: { ...p[tipo], [canal]: valor } }));
    setOk(true);
    setTimeout(() => setOk(false), 1500);
  };

  return (
    <Panel titulo="Notificaciones" descripcion="Elija por qué canal recibir cada tipo de alerta. Los cambios se guardan al instante.">
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <p className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <Mail className="size-4 shrink-0 text-sello-700" aria-hidden /> <span className="truncate">{perfil.correo}</span>
        </p>
        <p
          className={cn(
            'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm',
            perfil.telefono ? 'border-slate-200 bg-slate-50 text-slate-700' : 'border-amber-300 bg-amber-50 text-amber-900',
          )}
        >
          <Smartphone className="size-4 shrink-0" aria-hidden />
          {perfil.telefono ? <span className="font-mono">{perfil.telefono}</span> : 'Agregue un celular en Perfil para recibir SMS.'}
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="border-b border-slate-300 bg-slate-200/70 text-xs font-bold uppercase tracking-wider text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">
                Alerta
              </th>
              {CANALES.map((c) => (
                <th key={c.id} scope="col" className="w-28 px-3 py-3 text-center">
                  <span className="inline-flex items-center gap-1.5">
                    <c.icon className="size-3.5" aria-hidden /> {c.label}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALERTAS.map((a) => (
              <tr key={a.id} className="border-b border-slate-200 last:border-b-0 even:bg-slate-50">
                <td className="px-4 py-4">
                  <div className="flex items-start gap-3">
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', a.tono)}>
                      <a.icon className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{a.label}</p>
                      <p className="text-xs text-slate-500">{a.descripcion}</p>
                    </div>
                  </div>
                </td>
                {CANALES.map((c) => (
                  <td key={c.id} className="px-3 py-4 text-center">
                    <Switch
                      checked={prefs[a.id][c.id]}
                      onChange={(v) => cambiar(a.id, c.id, v)}
                      disabled={c.id === 'sms' && !perfil.telefono}
                      label={`${a.label} por ${c.label}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-xs text-slate-500">
          «En la plataforma» controla qué avisos aparecen en la campana de notificaciones. El envío por email y SMS requiere conectar un servicio de
          mensajería; mientras tanto se guarda su preferencia.
        </p>
        <AvisoGuardado visible={ok} texto="Preferencia guardada" />
      </div>
    </Panel>
  );
}

// ───────────────────────── Seguridad ─────────────────────────

function fortaleza(clave: string) {
  const reglas = [
    { ok: clave.length >= 10, texto: 'Al menos 10 caracteres' },
    { ok: /[A-Z]/.test(clave) && /[a-z]/.test(clave), texto: 'Mayúsculas y minúsculas' },
    { ok: /\d/.test(clave), texto: 'Al menos un número' },
    { ok: /[^A-Za-z0-9]/.test(clave), texto: 'Al menos un símbolo' },
  ];
  return { reglas, puntaje: reglas.filter((r) => r.ok).length };
}

const NIVEL = [
  { texto: 'Muy débil', color: 'bg-red-500' },
  { texto: 'Débil', color: 'bg-red-500' },
  { texto: 'Aceptable', color: 'bg-amber-500' },
  { texto: 'Buena', color: 'bg-emerald-500' },
  { texto: 'Excelente', color: 'bg-emerald-600' },
];

function describirDispositivo(ua: string) {
  const navegador = /Edg\//.test(ua) ? 'Microsoft Edge' : /Chrome\//.test(ua) ? 'Google Chrome' : /Firefox\//.test(ua) ? 'Mozilla Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const sistema = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Sistema desconocido';
  const movil = /Mobi|Android|iPhone/.test(ua);
  return { navegador, sistema, movil };
}

function SeccionSeguridad() {
  const ids = useId();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [dispositivo, setDispositivo] = useState<ReturnType<typeof describirDispositivo> | null>(null);
  const { reglas, puntaje } = fortaleza(nueva);
  const coincide = confirmar.length > 0 && confirmar === nueva;

  useEffect(() => setDispositivo(describirDispositivo(navigator.userAgent)), []);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          El inicio de sesión institucional aún no está activo en este entorno. El cambio de contraseña y la verificación en dos pasos se habilitarán
          al conectar el servicio de autenticación; puede revisar los requisitos desde ahora.
        </p>
      </div>

      <Panel
        titulo="Cambiar contraseña"
        descripcion="Use una contraseña única que no utilice en otros servicios."
        pie={
          <button type="button" disabled title="Disponible al activar el inicio de sesión" className={cn(ui.btn, ui.btnPrimary)}>
            <KeyRound className="size-4" aria-hidden /> Actualizar contraseña
          </button>
        }
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <Campo id={`${ids}-actual`} label="Contraseña actual">
              <input id={`${ids}-actual`} type="password" value={actual} onChange={(e) => setActual(e.target.value)} className={ui.input} autoComplete="current-password" />
            </Campo>
            <Campo id={`${ids}-nueva`} label="Nueva contraseña">
              <input id={`${ids}-nueva`} type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} className={ui.input} autoComplete="new-password" />
            </Campo>
            <Campo id={`${ids}-conf`} label="Confirmar nueva contraseña" error={confirmar && !coincide ? 'Las contraseñas no coinciden.' : undefined}>
              <input id={`${ids}-conf`} type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className={ui.input} autoComplete="new-password" />
            </Campo>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Seguridad de la contraseña</p>
            <div className="mt-2 grid grid-cols-4 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn('h-2 rounded-full', nueva && i < puntaje ? NIVEL[puntaje].color : 'bg-slate-200')} />
              ))}
            </div>
            <p className="mt-1 text-xs font-medium text-slate-600">{nueva ? NIVEL[puntaje].texto : 'Escriba una nueva contraseña'}</p>
            <ul className="mt-3 space-y-1.5">
              {reglas.map((r) => (
                <li key={r.texto} className={cn('flex items-center gap-2 text-sm', r.ok ? 'text-emerald-700' : 'text-slate-500')}>
                  {r.ok ? <CheckCircle2 className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />} {r.texto}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Panel>

      <Panel titulo="Autenticación en dos pasos (2FA)" descripcion="Además de la contraseña, se pedirá un código de una aplicación autenticadora.">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-indigo-100 text-indigo-700">
              <Smartphone className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-slate-900">Aplicación autenticadora</p>
              <p className="text-sm text-slate-500">Google Authenticator, Microsoft Authenticator u otra compatible con TOTP.</p>
              <span className="mt-1.5 inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">Desactivada</span>
            </div>
          </div>
          <Switch checked={false} onChange={() => undefined} disabled label="Activar autenticación en dos pasos" />
        </div>
      </Panel>

      <Panel titulo="Sesiones activas" descripcion="Dispositivos desde los que se usa la plataforma.">
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
          <li className="flex items-center gap-4 px-4 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sello-100 text-sello-700">
              {dispositivo?.movil ? <Smartphone className="size-5" aria-hidden /> : <Laptop className="size-5" aria-hidden />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">
                {dispositivo ? `${dispositivo.navegador} en ${dispositivo.sistema}` : 'Este dispositivo'}
                <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">Este dispositivo</span>
              </p>
              <p className="text-xs text-slate-500">Activa ahora · la ubicación e IP se registrarán con el servicio de sesiones</p>
            </div>
          </li>
        </ul>
        <p className="mt-3 text-xs text-slate-500">Las sesiones en otros dispositivos aparecerán aquí cuando el inicio de sesión esté activo.</p>
      </Panel>
    </div>
  );
}

// ───────────────────────── Preferencias ─────────────────────────

const TEMAS: { id: Tema; label: string; descripcion: string; icon: typeof Sun }[] = [
  { id: 'claro', label: 'Modo claro', descripcion: 'Fondos claros, ideal de día.', icon: Sun },
  { id: 'oscuro', label: 'Modo oscuro', descripcion: 'Reduce el brillo en ambientes con poca luz.', icon: Moon },
  { id: 'sistema', label: 'Según el sistema', descripcion: 'Sigue la configuración del equipo.', icon: Monitor },
];

const VISTAS: { id: VistaInicio; label: string; descripcion: string }[] = [
  { id: '/', label: 'Consulta de expedientes', descripcion: 'Buscador y listado general.' },
  { id: '/mis-expedientes', label: 'Mis expedientes', descripcion: 'Su cartera de casos con prioridades y notas.' },
  { id: '/reportes', label: 'Reportes', descripcion: 'Panel analítico del periodo.' },
];

function SeccionPreferencias() {
  const prefs = usePreferenciasSistema();
  const [ok, setOk] = useState(false);
  const confirmar = () => {
    setOk(true);
    setTimeout(() => setOk(false), 1500);
  };

  const elegirTema = (tema: Tema) => {
    guardarPreferenciasSistema((p) => ({ ...p, tema }));
    aplicarTema(tema);
    confirmar();
  };

  const previa = useMemo(
    () => ({
      claro: { fondo: 'bg-slate-100', barra: 'bg-[#062c26]', tarjeta: 'bg-white', linea: 'bg-slate-200' },
      oscuro: { fondo: 'bg-[#0b1220]', barra: 'bg-[#03130f]', tarjeta: 'bg-[#162033]', linea: 'bg-[#26324a]' },
    }),
    [],
  );

  return (
    <div className="space-y-6">
      <Panel titulo="Tema de la interfaz" descripcion="Se aplica de inmediato en esta pantalla y en las siguientes visitas.">
        <div className="grid gap-4 sm:grid-cols-3" role="radiogroup" aria-label="Tema">
          {TEMAS.map((t) => {
            const activo = prefs.tema === t.id;
            const p = t.id === 'oscuro' ? previa.oscuro : previa.claro;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => elegirTema(t.id)}
                className={cn(
                  'overflow-hidden rounded-xl border-2 text-left transition',
                  activo ? 'border-sello-600 shadow-md ring-4 ring-sello-600/15' : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <div className={cn('flex h-24 gap-2 p-2.5', t.id === 'sistema' ? 'bg-linear-to-r from-slate-100 from-50% to-[#0b1220] to-50%' : p.fondo)}>
                  <span className={cn('w-6 rounded', p.barra)} />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <span className={cn('h-5 rounded', t.id === 'sistema' ? 'bg-white/70' : p.tarjeta)} />
                    <span className={cn('h-3 w-2/3 rounded', p.linea)} />
                    <span className={cn('flex-1 rounded', t.id === 'sistema' ? 'bg-white/50' : p.tarjeta)} />
                  </span>
                </div>
                <div className="flex items-start gap-2.5 border-t border-slate-200 bg-white p-3">
                  <t.icon className={cn('mt-0.5 size-4 shrink-0', activo ? 'text-sello-700' : 'text-slate-500')} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{t.label}</span>
                    <span className="block text-xs text-slate-500">{t.descripcion}</span>
                  </span>
                  {activo && <CheckCircle2 className="size-5 shrink-0 text-sello-600" aria-hidden />}
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel titulo="Vista predeterminada al iniciar" descripcion="Pantalla que se abre al entrar a la plataforma.">
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Vista al iniciar">
          {VISTAS.map((v) => {
            const activo = prefs.inicio === v.id;
            return (
              <button
                key={v.id}
                type="button"
                role="radio"
                aria-checked={activo}
                onClick={() => {
                  guardarPreferenciasSistema((p) => ({ ...p, inicio: v.id }));
                  confirmar();
                }}
                className={cn(
                  'flex items-start gap-3 rounded-xl border-2 p-4 text-left transition',
                  activo ? 'border-sello-600 bg-sello-50' : 'border-slate-200 bg-white hover:border-slate-300',
                )}
              >
                <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2', activo ? 'border-sello-600' : 'border-slate-300')}>
                  {activo && <span className="size-2.5 rounded-full bg-sello-600" />}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{v.label}</span>
                  <span className="block text-xs text-slate-500">{v.descripcion}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex justify-end">
          <AvisoGuardado visible={ok} texto="Preferencia guardada" />
        </div>
      </Panel>
    </div>
  );
}
