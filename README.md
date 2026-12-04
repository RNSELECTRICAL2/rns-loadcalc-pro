# RNS Electrical Tools PRO

Versión de desarrollo para validar el plan maestro de RNS Electrical Solutions PR. Conserva el icono, la identidad negra y dorada y la ruta del repositorio que usa GitHub Pages. Los informes residenciales muestran PE 13674 y PPPE-PV-3460.

## Fase 1. Inspecciones y carga residencial

- El historial local permite guardar, buscar y editar inspecciones. Abrir una inspección restaura sus valores. Nueva inspección limpia el borrador y conserva el historial. Se puede quitar cualquier equipo personalizado.
- El método opcional aplica NEC 2017 §220.82 a viviendas elegibles. Pide verificar edición, suministro de tres hilos y ampacidad mínima. Requiere revisión independiente de EVSE y climatización simultánea. La estimación de corriente no sustituye la verificación por línea y neutro.
- El método estándar calcula los tramos residenciales de la tabla 220.42. Incluye una ayuda para una estufa doméstica de hasta 12 kW y una secadora según §§220.54–55. Las demás partidas y los casos de múltiples equipos requieren subtotales evaluados por el profesional, incluyendo ajustes de enseres, motores, climatización, cargas continuas y EVSE. El cálculo exige confirmación antes de mostrar la demanda.
- El botón de respaldo exporta un JSON que se puede guardar en una carpeta de OneDrive. En equipos compatibles abre el menú de compartir. La importación conserva los registros locales existentes cuando coincide el identificador y reasigna el número cuando dos registros distintos lo comparten.
- El informe residencial se genera con la función de impresión del navegador. El formato CSS solicita carta. Para un inventario extenso, el navegador añade páginas para conservar el contenido.

## Fase 2. Alcance de las herramientas

| Herramienta | Operación | Revisión pendiente por proyecto |
|---|---|---|
| Carga comercial | Suma los VA conectados y de demanda por grupo conforme a los factores ingresados | Ocupación, artículo y edición aplicables, ajustes por motores y cargas continuas, balance |
| Caída de voltaje | Aproximación (K I L(Rcosphi+Xsinphi)/1000), (K=2) monofásico o (sqrt3) trifásico | R/X para instalación y temperatura, tensión y carga reales |
| Calibre de conductores | Aplica factores a la ampacidad base y el límite del conductor o terminal ingresado | Tabla NEC vigente, material, aislamientos, reglas de conductor pequeño y condiciones especiales |
| Llenado de tuberías | Compara las áreas ingresadas con 53%, 31% o 40% para uno, dos o más conductores | Tablas y dimensiones de la tubería y cables. Los niples requieren revisión aparte |
| Protecciones | Compara carga no continua más 125% de carga continua frente a la protección y ampacidad ingresadas | AIC, coordinación, protección especial, GFCI/AFCI y excepciones |
| Sistemas fotovoltaicos | Potencia DC, Voc en frío, Vmp en frío y calor e Isc de placa | Corrientes límite de equipo, Art. 690/705, condiciones de diseño, protecciones e interconexión |
| Transformadores | Corriente de plena carga monofásica o trifásica equilibrada | Impedancia, arranque, protecciones, conductor, neutro y puesta a tierra |

## Fase 3. Expedientes, LUMA y certificación

- Los números de informe RNS se asignan al guardar y se mantienen en ediciones. El consecutivo es local a cada historial. La numeración oficial de certificaciones se introduce en el campo correspondiente.
- La sección Certificaciones y censos LUMA reutiliza la aplicación de certificaciones y sus plantillas: LUMA residencial 4375.011, comercial 4375.012 y certificación eléctrica 01/22. Sus PDF son borradores para revisión. Los formularios deben cotejarse con el trámite y la versión exigida.
- El traspaso directo está habilitado para carga residencial elegible por §220.82, sin EVSE y con climatización de solo refrigeración. Comprueba la presencia de cliente, fecha y dirección, y conserva los VA de placa. Para cargas comerciales o residenciales que queden fuera de ese flujo, el expediente se prepara en Certificaciones con sus partidas y categorías propias.
- El traspaso no completa la carga confirmada de la certificación ni aplica una firma. El profesional revisa el expediente, completa los campos requeridos y firma mediante el procedimiento que corresponda.
- Los dos módulos tienen respaldos locales separados. En Certificaciones, descarga el respaldo desde Respaldo local y guárdalo junto al historial de inspecciones en OneDrive. La opción de copia directa requiere un registro en Microsoft Entra y guarda ambos archivos por separado en la carpeta privada de la aplicación. La subida se inicia con un botón, después del acceso en Microsoft. El acceso dura la sesión de esa página.

## Verificación y acceso pendiente

- Se probó el flujo en Edge de escritorio y con vistas móviles de 320 y 375 px. Falta repetir instalación, carga sin red, impresión y compartir en Safari de un iPhone físico.
- Para publicación, iniciar sesión directamente en GitHub con la cuenta que tenga escritura en el repositorio. Mantener GitHub Pages en su ruta actual. Después de confirmar el despliegue, repetir carga, actualización y funcionamiento sin red desde la dirección publicada.
- Para activar la copia directa a OneDrive personal, registrar en Microsoft Entra una aplicación de una sola página (SPA) que admita cuentas Microsoft personales. Registrar exactamente `https://rnselectrical2.github.io/rns-loadcalc-pro/` como URL de retorno y agregar el permiso delegado Microsoft Graph `Files.ReadWrite.AppFolder`. Introducir solo el identificador público de la aplicación en RNS Tools. La autenticación y el consentimiento se realizan en Microsoft. La integración usa código de autorización con PKCE y mantiene el token de corta duración en memoria. Queda pendiente la prueba real de cuenta, consentimiento y subida. La copia directa actual usa cuentas personales. La exportación manual sigue disponible en otras cuentas.

## Referencias

- [NFPA, §220.42 y tabla residencial](https://docinfofiles.nfpa.org/files/AboutTheCodes/70/2%20of%208%2070_A2019_NEC_FD_PIResponses.pdf#page=40)
- [ICC, referencia eléctrica de NEC 2017 en IRC 2018](https://codes.iccsafe.org/content/IRC2018/chapter-34-general-requirements)
- [Colegio de Peritos Electricistas, formularios de LUMA](https://www.peritoselectricistas.org/solicitudes-y-documentos-luma/)
- [Microsoft, carpeta de aplicación en OneDrive](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder)
