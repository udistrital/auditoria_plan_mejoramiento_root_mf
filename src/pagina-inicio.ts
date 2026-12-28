/** Tablero de Control del Plan de Mejoramiento (plan-anual-auditoria-mf). */
export const RUTA_TABLERO =
  "/gestion-auditoria/plan-mejoramiento/tablero-control";

/** Raíz del sistema y opción «Inicio» del menú del core: ninguna tiene vista propia. */
const RUTAS_INICIO = ["/", "/pages"];

/** Roles con vista en el tablero; los demás permanecen en la página de inicio. */
const ROLES_TABLERO = [
  "ADMIN_SISIFO",
  "JEFE_CONTROL_INTERNO",
  "SECRETARIO_AUDITOR",
  "AUDITOR_EXPERTO",
  "AUDITOR",
  "AUDITOR_ASISTENTE",
  "JEFE_DEPENDENCIA",
  "ASISTENTE_DEPENDENCIA",
  "EJECUTOR_AUDITADO",
];

const INTERVALO_SESION_MS = 250;

let espera: ReturnType<typeof setInterval> | undefined;

function esInicio(): boolean {
  const ruta = window.location.pathname.replace(/\/+$/, "") || "/";
  return RUTAS_INICIO.includes(ruta);
}

/** El core recibe los tokens en el hash (o el state del cierre de sesión) y debe leerlos primero. */
function autenticacionEnCurso(): boolean {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  return (
    hash.has("id_token") ||
    hash.has("error") ||
    new URLSearchParams(window.location.search).has("state")
  );
}

/** Roles de la sesión vigente que guarda el core; null mientras no haya sesión. */
function rolesDeSesion(): string[] | null {
  try {
    const vence = Date.parse(localStorage.getItem("expires_at") || "");
    const usuario = localStorage.getItem("user");
    if (
      !localStorage.getItem("id_token") ||
      !usuario ||
      !(vence > Date.now())
    ) {
      return null;
    }
    const { user, userService } = JSON.parse(atob(usuario));
    return [...(user?.role ?? []), ...(userService?.role ?? [])];
  } catch {
    return null;
  }
}

function detenerEspera(): void {
  clearInterval(espera);
  espera = undefined;
}

function revisarInicio(): void {
  if (!esInicio()) {
    detenerEspera();
    return;
  }

  const roles = autenticacionEnCurso() ? null : rolesDeSesion();
  if (!roles) {
    // El core no avisa a la aplicación raíz cuando termina de iniciar la sesión
    espera ??= setInterval(revisarInicio, INTERVALO_SESION_MS);
    return;
  }

  detenerEspera();
  if (roles.some((rol) => ROLES_TABLERO.includes(rol))) {
    // Reemplaza la entrada del historial para que «Atrás» no regrese a la redirección
    window.history.replaceState(null, "", RUTA_TABLERO);
  }
}

/** Muestra el Tablero de Control como primera vista al entrar al sistema. */
export function activarPaginaInicio(): void {
  window.addEventListener("single-spa:routing-event", revisarInicio);
  revisarInicio();
}
