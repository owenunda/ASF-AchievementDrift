# ASF-AchievementDrift

[🇬🇧 Read in English](README.md) · **Español**

Plugin para [ArchiSteamFarm](https://github.com/JustArchiNET/ArchiSteamFarm) que desbloquea logros de forma gradual y realista mientras farmeas horas.

<img src="docs/images/demo.gif" alt="El panel web: juegos en progreso y los logros de un juego con su fecha estimada de desbloqueo" width="480">

## ⚠️ Aviso importante

- **Modificar logros va contra los términos de Steam.** Úsalo bajo tu propia responsabilidad.
- Hay riesgo en juegos con anti-cheat (VAC) o con estadísticas validadas en el servidor. El plugin excluye por defecto los juegos con VAC y los online/multijugador, pero la detección no es perfecta (algunos juegos online no declaran sus categorías): usa `Blacklist` si dudas.
- El plugin empieza en modo **Simulación** (`DryRun`): solo escribe en el log lo que haría y nunca toca Steam. Pasar a **Real** lo decides tú.

## Qué hace

- Los logros salen del % global de obtención más alto al más bajo: los raros salen **al final**, tras esperas más largas.
- Cada juego tarda **como mínimo `MinDays` días de calendario** (30 por defecto) en completarse, mientras no amplíes el horario activo después de crear su plan (ver preguntas frecuentes).
- El orden y los tiempos de desbloqueo son **aleatorios**.
- Solo avanza en juegos que el bot **está jugando en ese momento** (`GamesPlayedWhileIdle` o el farmeo de cromos). Si un juego deja de jugarse, su progreso se pausa.
- Solo desbloquea dentro de un **horario humano** configurable, en tu zona horaria.
- Como máximo `MaxActiveGames` juegos (2 por defecto) están en progreso a la vez; el resto espera turno. Si un juego empezado se sigue jugando pero no consigue hueco (por ejemplo, tras bajar `MaxActiveGames`), se borra su plan; si más adelante consigue hueco, se crea uno nuevo desde su estado actual en Steam.
- Excluye automáticamente juegos con VAC y juegos online/multijugador, además de tu lista negra (`Blacklist`). Una lista blanca (`Allowlist`) fuerza la inclusión de juegos concretos, salvo los que tienen VAC mientras `ExcludeVac` esté activado (VAC siempre gana).
- También se excluyen los juegos sin datos de tienda o sin la categoría «Logros de Steam»; la `Allowlist` los fuerza igualmente (también a los online, pero no a los VAC si `ExcludeVac` está activado).
- **Varias cuentas**: cada bot tiene su propia configuración y sus planes, y los comandos aceptan los bots como en ASF (`!drift status ASF`).
- **Inglés y español**: el panel web tiene un selector EN/ES; los comandos y el log siguen el idioma de ASF (ver [Idioma](#idioma)).

## Capturas

**Panel web (`/drift/`)**: la etiqueta de arriba te dice de un vistazo si está desbloqueando de verdad o solo simulando. Debajo, cada juego en progreso con su carátula, el avance del plan y el siguiente logro. Los juegos terminados ya no aparecen.

![Panel web con los juegos en progreso](docs/images/panel-status.webp)

<img src="docs/images/game-card.png" alt="Tarjeta de un juego: estado, logros, avance del plan y siguiente logro" width="300">

**Ver logros**: la lista completa del juego, como en Steam, con el % global de jugadores y el estado de cada logro en el plan.

![Logros conseguidos de un juego](docs/images/achievements-unlocked.png)

![Logros pendientes con su fecha estimada](docs/images/achievements-locked.png)

**Configuración**: agrupada en *Funcionamiento*, *Ritmo* y *Qué juegos*, con una explicación corta debajo de cada opción. El modo es una elección clara entre Simulación y Real, y el horario activo se elige con dos selectores de hora. Los cambios se aplican al instante. (Las capturas están en inglés; el panel también está en español.)

<img src="docs/images/panel-config.png" alt="Pestaña de configuración: modo, ritmo y qué juegos" width="480">

**`!drift status ASF`** desde la página Comandos de ASF.

![Salida del comando !drift status ASF](docs/images/command-status.png)

## Cómo funciona el algoritmo

El plan de un juego se crea la primera vez que un juego elegible aparece en reproducción:

1. **Candidatos:** los logros no desbloqueados y no protegidos, cada uno con su % global de obtención `p` (acotado a `[0,1 ; 100]`; si Steam no lo da se usa 50).
2. **Presupuesto:** `T = aleatorio(MinDays, MaxDays) × minutos de franja por día × (pendientes / total)`. En un día de calendario no caben más minutos activos que los de la franja, así que un juego empezado desde cero no se completa antes de `MinDays` días mientras no se amplíe el horario `ActiveHours` después de crear el plan (el plan se mide en minutos activos: ampliar la franja da más minutos por día).
3. **Orden:** del `p` más alto al más bajo; los logros con el mismo `p` se ordenan al azar. Los planes creados por versiones anteriores se reordenan igual al cargarse, reutilizando sus tiempos planificados, así que su duración no cambia.
4. **Espaciado:** el hueco previo de cada logro es `(1/√p) × aleatorio(0,5 ; 1,5)`. Los huecos se escalan para que sumen `T`, con un mínimo de 15 minutos activos entre logros.

**Ejemplo:** horario `10:00-01:00` (15 h = 900 minutos al día), `MinDays = 30` y `MaxDays = 45`. El presupuesto de un juego nuevo está entre 30 × 900 = **27 000** y 45 × 900 = **40 500** minutos activos. Un logro del 2 % espera en promedio unas 6 veces más que uno del 80 % (`√(80/2) ≈ 6,3`), y siempre sale después de él.

Cada minuto (un «tick») el plugin suma un minuto activo a los juegos en progreso y desbloquea, como máximo, **un logro por tick y por bot**: el pendiente más antiguo cuyo momento ya llegó. Aunque se acumulen varios logros vencidos (por ejemplo tras una pausa), un mismo juego nunca desbloquea dos logros con menos de 15 minutos activos de diferencia.

Si Steam falla con un juego (no responde, da un error temporal o no se puede crear su plan), ese juego deja su hueco a otro y se reintenta pasados 30 minutos; los demás juegos siguen avanzando. Si el mismo logro falla 5 veces seguidas, se salta. Si no se pueden obtener los porcentajes globales tras 3 intentos, el plan se crea suponiendo un 50 % para cada logro.

## Requisitos

- ASF **7.x** (recomendado) o **6.3.10.5** y versiones 6.x posteriores. ASF 7 cambió la API de plugins, así que cada release trae un zip por versión de ASF (ver [Instalación](#instalación)).
- Funciona con la build **`generic`** de ASF y con las builds por sistema operativo (`win-x64`, `linux-x64`…). Estas se publican recortadas (*trimmed*) y no tienen base de datos de zonas horarias: ahí `ActiveHours` sigue la zona horaria del sistema y la opción `TimeZone` no está disponible (el plugin lo avisa en el log al cargar). Si necesitas `TimeZone`, usa la build `generic`. **La imagen oficial de Docker (`justarchi/archisteamfarm`) también está recortada** y los contenedores suelen ir en UTC, así que con Docker ejecuta ASF-generic sobre la imagen de .NET de Microsoft (ver [Docker](#docker)).
- El bot debe estar farmeando horas, normalmente con `GamesPlayedWhileIdle` (o farmeando cromos).

## Instalación

1. Descarga el zip de tu versión de ASF del [último release](https://github.com/owenunda/ASF-AchievementDrift/releases/latest): `AchievementDrift-V7.zip` para ASF 7.x, `AchievementDrift-V6.zip` para ASF 6.x. Tu versión de ASF aparece abajo en el panel de ASF y en la primera línea del log.
2. Extrae el contenido en `plugins/AchievementDrift/` dentro de tu carpeta de ASF.
3. Reinicia ASF.
4. Comprueba en el log la línea `AchievementDrift ... cargado` y que el plugin aparece en la pestaña **Plugins** del panel de ASF.

### Docker

La imagen oficial está recortada (sin `TimeZone`, ver [Requisitos](#requisitos)), así que ejecuta la build `generic` sobre `mcr.microsoft.com/dotnet/aspnet`. Descarga [`ASF-generic.zip`](https://github.com/JustArchiNET/ArchiSteamFarm/releases/latest), extráelo en una carpeta (`./asf` abajo, con dueño UID 1000) y usa un compose como este:

```yaml
services:
  asf:
    image: mcr.microsoft.com/dotnet/aspnet:11.0
    restart: unless-stopped
    user: "1000:1000"
    working_dir: /asf
    entrypoint: ["dotnet", "/asf/ArchiSteamFarm.dll", "--no-restart"]
    environment:
      - ASF_CRYPTKEY=${ASF_CRYPTKEY}
      - ASPNETCORE_URLS=
      - HOME=/asf
    volumes:
      - ./asf:/asf
      - ./config:/asf/config
      - ./logs:/asf/logs
    ports:
      - "1242:1242"
```

- El plugin va en `./asf/plugins/AchievementDrift/` (junto a los plugins oficiales que trae ASF-generic).
- ASF se actualiza solo dentro de `./asf`: tras una actualización se cierra (`--no-restart`) y Docker lo vuelve a arrancar.
- ASF 7 necesita .NET 11 (`aspnet:11.0`); ASF 6 funciona con `aspnet:10.0`. **Antes de que ASF se actualice solo de 6 a 7**, cambia la imagen a `aspnet:11.0` y añade `DOTNET_ROLL_FORWARD=Major` en `environment`: permite que ASF 6 siga funcionando sobre .NET 11 hasta la actualización, y así el contenedor no se rompe cuando llegue la nueva versión. Puedes quitarlo cuando ya estés en ASF 7.
- Para que la IPC escuche dentro del contenedor, `config/IPC.config` debe enlazar `http://*:1242`.
- Los contenedores suelen ejecutarse en **UTC**: configura `TimeZone` con tu zona (el panel `/drift/` detecta la de tu navegador y te ofrece usarla); si no, el horario activo se aplicará en hora UTC.

## Actualizaciones automáticas

Con los valores por defecto de ASF (`PluginsUpdateMode` = `Whitelist` y `PluginsUpdateList` vacía) **ningún plugin se actualiza solo**. Para activarlo en este plugin, añade `AchievementDrift` a `PluginsUpdateList` en `config/ASF.json` (manteniendo `Whitelist`) y reinicia ASF:

```json
{
  "PluginsUpdateList": ["AchievementDrift"]
}
```

ASF revisa al arrancar y luego cada `UpdatePeriod` horas (24 por defecto). Da igual cuándo lo actives: en su siguiente revisión instala la última versión disponible.

Cuando hay una versión nueva, el panel `/drift/` muestra un aviso con lo que cambió, un enlace de descarga para tu versión de ASF y, si las actualizaciones automáticas están desactivadas, cómo activarlas. Marca **No volver a mostrar para esta versión** para ocultarlo hasta la siguiente.

Con `UpdateChannel` = `Stable` (el valor por defecto) ASF solo toma los releases marcados como estables/«latest»; con `PreRelease` también toma las versiones de prueba. `UpdateChannel` también se define en `config/ASF.json`. En ese archivo los valores de enumeración son numéricos: `PluginsUpdateMode`: `0` = `Whitelist`, `1` = `Blacklist`; `UpdateChannel`: `1` = `Stable`, `2` = `PreRelease`.

## Primeros pasos

1. Abre `https://<tu-asf>/drift/` (**con la barra final**).
2. Introduce el `IPCPassword` de ASF (se guarda en el navegador).
3. En **Configuración**, elige tu horario activo y acepta la zona horaria que detecta la página (o ajusta la tuya).
4. Deja el modo **Simulación** un tiempo y revisa el log: verás líneas `[AchievementDrift][DryRun] Desbloquearía "..." ...`. El estado muestra los logros simulados como hechos, solo para que veas el avance: en Steam no se obtiene nada.
5. Cuando estés conforme, elige **Real** y guarda. Todo plan con logros simulados se descarta y se vuelve a crear desde tu progreso real en Steam.

## Idioma

- **Panel web:** los botones **EN / ES** del encabezado cambian el idioma. La primera vez se usa el del navegador; tu elección se recuerda. Los nombres de los logros de la ventana «Ver logros» se piden a Steam en el idioma del panel.
- **Comandos y log:** siguen el idioma de ASF. Español si ASF se ejecuta con una cultura española; inglés en cualquier otro caso. Para tenerlos en español, pon `"CurrentCulture": "es-ES"` en `config/ASF.json` (también cambia los mensajes propios de ASF).
- Los nombres de logros guardados en un plan (el «Siguiente: …» de las tarjetas y de `!drift status`) mantienen el idioma activo cuando se creó el plan.

## Configuración

Cada bot tiene su archivo `config/AchievementDrift/<bot>.config.json`. Se edita desde la página web (`/drift/`) o por la API IPC, y los cambios se aplican **en caliente**, sin reiniciar. Si editas el archivo a mano con ASF en marcha, el cambio no se aplica hasta reiniciar ASF y puede sobrescribirse con el siguiente guardado desde la web, la API o los comandos. La configuración vive solo en este archivo (no en el JSON del bot de ASF).

| Clave | En el panel | Por defecto | Descripción |
|---|---|---|---|
| `Enabled` | Activado | `true` | Activa el plugin para este bot. |
| `DryRun` | Modo: Simulación / Real | `true` (Simulación) | Simulación escribe en el log lo que haría sin desbloquear nada. Pasar a Real lo decides tú. |
| `MinDays` | Tiempo para completar cada juego: entre… | `30` | Días mínimos para completar un juego. |
| `MaxDays` | …y… días | `45` | Días máximos (techo del sorteo). Debe ser ≥ `MinDays`. |
| `MaxActiveGames` | Juegos en progreso a la vez | `2` | De 1 a 10. Si lo bajas, se borra el plan de los juegos empezados que se queden sin hueco. |
| `ActiveHours` | Horario activo: desde… hasta… | `"10:00-01:00"` | Franja `HH:mm-HH:mm`; puede cruzar la medianoche, y la misma hora de inicio y de fin significa todo el día. |
| `TimeZone` | Zona horaria | zona del sistema | Identificador IANA (por ejemplo `America/Bogota`). En Docker el contenedor suele estar en UTC: configúralo (el panel web te ofrece la zona de tu navegador). Solo disponible en la build `generic` de ASF. |
| `ExcludeVac` | Saltar juegos con anti-cheat VAC | `true` | Excluye juegos con VAC. |
| `ExcludeOnline` | Saltar juegos online y multijugador | `true` | Excluye juegos con categorías online/multijugador. |
| `Blacklist` | Juegos excluidos | `[]` | Appids excluidos siempre. |
| `Allowlist` | Juegos incluidos siempre | `[]` | Appids incluidos aunque sean online, no tengan datos de tienda o no muestren logros (salvo que estén en `Blacklist`, o tengan VAC con `ExcludeVac` activado). |

El **appid** es el número que aparece en la dirección del juego en la tienda de Steam: `store.steampowered.com/app/`**`730`**`/...`.

Los valores inválidos se rechazan (la API responde 400 con un mensaje); si el archivo está corrupto se ignora con un aviso en el log y se usan los valores por defecto. Cambiar `MinDays`/`MaxDays` no regenera planes existentes, solo afecta a planes nuevos.

## Comandos

Requieren permiso `Master` sobre cada bot en el que actúan.

| Comando | Qué hace |
|---|---|
| `!drift status [bots]` | Progreso de cada juego en curso, próximo logro y ETA (los juegos completados no se muestran). Termina con la ruta del panel web (`/drift/`). |
| `!drift on [bots]` / `!drift off [bots]` | Activa o desactiva el plugin para esos bots (`Enabled`). |
| `!drift plan [bots] <appid>` | Muestra el plan de un juego sin desbloquear nada. |
| `!drift replan [bots] <appid>` | Elimina el plan de un juego; se regenera cuando el juego vuelva a estar activo. |

Sin `[bots]`, el comando se aplica al bot que lo recibe. Como en los comandos de ASF, `[bots]` acepta nombres de bots separados por comas o `ASF` para todos, por ejemplo `!drift status ASF`: cada bot responde en sus propias líneas y la ruta del panel sale una sola vez al final.

## API IPC

Protegida por el `IPCPassword` de ASF y visible en Swagger. Las respuestas siguen el formato `GenericResponse` de ASF (propiedades en PascalCase). Los mensajes siguen la cabecera `Accept-Language` (`en` o `es`).

| Método y ruta | Descripción |
|---|---|
| `GET /Api/Drift/Bots` | Nombres de los bots. |
| `GET /Api/Drift/{bot}` | Estado: juegos, logros obtenidos/total, % del plan, próximo logro. |
| `GET /Api/Drift/{bot}/Games/{appid}` | Logros de un juego: estado en vivo en Steam (nombre, descripción, icono, conseguido), % global y estado en el plan (siguiente, programado con fecha estimada, desbloqueado por Drift, protegido, saltado). Se cachea 1 minuto. |
| `GET /Api/Drift/{bot}/Config` | Configuración del bot. |
| `POST /Api/Drift/{bot}/Config` | Guarda la configuración (validada). |

```bash
curl -H "Authentication: <IPCPassword>" https://<tu-asf>/Api/Drift/<bot>
```

## Archivos que crea

Todo se guarda en `config/AchievementDrift/` (nunca en la carpeta del plugin, porque las actualizaciones de plugins la reemplazan):

- `<bot>.config.json`: configuración del bot.
- `<bot>.state.json`: planes y progreso del bot.
- `store-cache.json`: datos de la tienda (nombre, VAC, categorías) por appid.

Para **reiniciar el progreso** de un bot: detén ASF y borra su `<bot>.state.json`.

## Preguntas frecuentes

**¿Por qué no avanza?** Revisa que: (1) estés dentro del horario `ActiveHours` y de la zona `TimeZone`; (2) el juego no esté excluido (VAC, online o `Blacklist`); (3) el juego esté en `GamesPlayedWhileIdle` o se esté farmeando; (4) no haya ya `MaxActiveGames` juegos ocupando los huecos; (5) `Enabled` sea `true` y el bot esté conectado.

**¿Funciona si uso `!play`?** No. ASF no guarda qué juegos se le piden con `!play`, así que el plugin no puede detectarlos. Usa `GamesPlayedWhileIdle`.

**¿Por qué se excluyó un juego?** El log indica el motivo con una línea `[AchievementDrift] Se excluye ...` (`Excluding ...` si ASF está en inglés). Puedes forzar su inclusión con `Allowlist` (no sirve para juegos con VAC mientras `ExcludeVac` esté activado) o excluirlo siempre con `Blacklist`.

**¿Qué pasa con los logros protegidos?** Se saltan: nunca entran al plan. Si Steam rechaza un desbloqueo, ese logro se marca como saltado y se registra un aviso. Los errores temporales de Steam (ocupado, no disponible, límite de peticiones, sin conexión…) no lo saltan: se reintenta más tarde.

**Cambié el horario y ahora va más rápido.** Los planes se miden en minutos activos. Ampliar el horario acelera el calendario (más minutos activos por día); reducirlo lo alarga.

**La página `/drift` me lleva al panel de ASF o da 404.** La URL debe terminar con barra: `https://<tu-asf>/drift/`.

**¿Hay un botón en el panel de ASF para abrirlo?** Está en camino: ASF ya informa la dirección de la página web de cada plugin ([ArchiSteamFarm#3631](https://github.com/JustArchiNET/ArchiSteamFarm/issues/3631)) y ASF-ui muestra un enlace **Open web interface** en su página **Plugins** ([ASF-ui#1771](https://github.com/JustArchiNET/ASF-ui/pull/1771)). Las dos cosas llegan con una próxima versión de ASF, sin cambios en el plugin. Mientras tanto, guarda `https://<tu-asf>/drift/` en marcadores; desde la página del plugin, **← ASF** te devuelve.

**¿Qué significa «Simulación» o «Real» arriba del panel?** Es el modo del bot elegido. **Real** desbloquea logros en Steam; **Simulación** solo escribe en el log lo que haría. Se cambia en **Configuración**.

**Veo el error «Tu build de ASF parece recortada» y el plugin queda desactivado.** A tu build de ASF le falta algo que el plugin necesita: actualiza el plugin o usa la build `generic` (con Docker, ver [Docker](#docker)). El aviso sobre la base de datos de zonas horarias es distinto: el plugin funciona, solo no está disponible `TimeZone`.

## Compilar desde el código

```bash
git clone --recursive https://github.com/owenunda/ASF-AchievementDrift.git
cd ASF-AchievementDrift
dotnet test AchievementDrift.Tests
dotnet publish AchievementDrift -c Release -o out
```

Más detalles en [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Licencia

[Apache-2.0](LICENSE.txt).
