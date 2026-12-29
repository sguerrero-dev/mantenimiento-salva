# Programación de mantenimiento

Diagrama de Gantt de los mantenimientos de las plantas solares de Salva Energy: qué se hizo, qué está programado y qué se venció, por planta y por año.

- `index.html`: la página y los estilos.
- `app.js`: el Gantt, los filtros, la ficha de cada planta y los formularios.
- `ejemplo.js`: simulación con mantenimientos inventados, en `?ejemplo`. No guarda nada.
- `sharepoint.js`: inicio de sesión con Microsoft 365 y datos.

## Dónde están los datos
En el sitio de SharePoint **Salva Energy**. El repositorio no contiene datos de clientes.

- Lista **Mantenimientos**: una fila por mantenimiento.
- Lista **Mantenimientos Metas**: por planta, los mantenimientos al año (3 si no está) y si tiene contrato (`Sí` o `No`; vacío cuenta como sin contrato).
- Archivo `Programacion Mantenimiento/datos.js`: la ficha técnica de las plantas. La app solo lo lee; una planta nueva en ese archivo sale sola en el Gantt.

## Reglas
- Un mantenimiento programado con fecha anterior a hoy cuenta como vencido.
- Una planta sin contrato no se puede programar; solo se registran mantenimientos hechos.
- El avance de cada planta es hechos / meta del año.
- Cargar un respaldo agrega o actualiza registros; no borra los que ya están.

## Conexión
App en Entra ID: `Generador de preventas solares`, permiso delegado `Sites.ReadWrite.All`. El inicio de sesión usa la dirección de retorno de `generador-preventas/auth.html`; si ese repositorio se elimina, hay que registrar otra y cambiarla en `sharepoint.js`.
