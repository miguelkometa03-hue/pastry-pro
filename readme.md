# 🥖 Pastry-Pro

Calculadora de formulación para panadería y pastelería: porcentaje panadero, hidratación, costos reales y precio de venta, desde el celular.

**[Abrir en el navegador](https://miguelkometa03-hue.github.io/pastry-pro/)** · **[Descargar APK para Android](https://github.com/miguelkometa03-hue/pastry-pro/releases/latest)**

## Formula y costea

| Formulación | Costos y precio sugerido | Ficha técnica |
| :---: | :---: | :---: |
| <img src="screenshots/calcular.png" width="250" alt="Laboratorio de formulación"> | <img src="screenshots/costos.png" width="250" alt="Costos y precio sugerido"> | <img src="screenshots/ficha.png" width="250" alt="Ficha técnica"> |

## Organiza tus recetas

| Mis fórmulas | Catálogo de ingredientes | Importar receta |
| :---: | :---: | :---: |
| <img src="screenshots/formulas.png" width="250" alt="Lista de fórmulas"> | <img src="screenshots/catalogo.png" width="250" alt="Catálogo de ingredientes"> | <img src="screenshots/importar.png" width="250" alt="Importar receta"> |

## Produce y ajusta

| Agua y hielo | Materia prima | Club del panadero |
| :---: | :---: | :---: |
| <img src="screenshots/agua.png" width="250" alt="Cálculo de agua y hielo"> | <img src="screenshots/materia.png" width="250" alt="Materia prima e inventario"> | <img src="screenshots/club.png" width="250" alt="Gremios de panaderos por país"> |

## Revisión con IA (Pro)

<img src="screenshots/ia.png" width="250" alt="Revisión de recetas con IA">

La imagen muestra una respuesta de prueba. Para usarla necesitas tu propia clave de Gemini.

## Biblioteca de recetas

La app trae recetas públicas que se pueden guardar en tus fórmulas. Los usuarios con cuenta envían las suyas y aparecen cuando las apruebas.

## Cuentas y planes

Las cuentas usan Supabase (`supabase/esquema.sql`). Cada cuenta nueva tiene 10 días de Pro. En el **SQL Editor** de Supabase:

```sql
select public.activar_plan('correo@ejemplo.com', 30);
insert into public.activation_codes (code, days, max_uses) values ('PANADERO30', 30, 20);
select id, recipe->>'name' from public.library_recipes where status = 'pending';
update public.library_recipes set status = 'approved' where id = 'PEGA-EL-ID';
```

Los códigos se escriben en mayúsculas.

## Planes

| Básico (gratis) | Pro (prueba gratis por ahora) |
| --- | --- |
| Formulación e hidratación | Costos y precio de venta |
| Guardar, importar y descargar recetas | Historial de precios |
| Agua y hielo según la temperatura | Revisión de recetas y fotos con IA |
| Producción, materia prima e inventario | |
| Ficha técnica, alérgenos y gremios por país | |

Los valores de las capturas son de ejemplo. Consulta la [política de privacidad](https://miguelkometa03-hue.github.io/pastry-pro/privacidad.html).

## Instalar en Android

1. Descarga `Pastry-Pro.apk` desde [Releases](https://github.com/miguelkometa03-hue/pastry-pro/releases/latest).
2. Ábrelo y permite la instalación desde esa fuente.

## Desarrollo

```bash
git clone https://github.com/miguelkometa03-hue/pastry-pro.git
cd pastry-pro/expo
npm install --legacy-peer-deps
npx expo start
```

Versión web estática: `npx expo export --platform web`

Hecha con Expo (React Native) y TypeScript. Cada cambio en `main` publica la web en GitHub Pages; los cambios en `expo/` generan además una APK nueva.

Desarrollado por Miguel Ángel Digital.
