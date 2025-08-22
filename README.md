# 🛒 Sistema de Gestión de Pedidos


### 🚀 **Comandos para Ejecutar el Proyecto**

```bash
# Ejecutar en modo desarrollo
npm run dev

# Construir para producción
npm run build

# Vista previa de la build
npm run preview

# Ejecutar linter
npm run lint
```

### 📱 **Acceso a la Aplicación**

- **Desarrollo**: http://localhost:5173
- **Producción**: Después de `npm run build`, los archivos estarán en la carpeta `dist/`

## 📋 Descripción

Aplicación web completa para la gestión de pedidos online, desarrollada con React y Firebase. Permite a los usuarios ver productos, agregar al carrito, realizar pedidos y gestionar el inventario.

## ✨ Características 

### 🔐 Autenticación
- **Sistema de login/registro** con Firebase Authentication
- **Roles de usuario**: Cliente y Administrador
- **Sesiones persistentes** con tokens personalizados
- **Botón de cerrar sesión** integrado

### 🛍️ Gestión de Productos
- **Catálogo de productos** con información detallada
- **Control de stock** en tiempo real
- **Eliminación automática de duplicados** por ID de documento
- **Productos gestionados desde Firebase** (sin inserción automática)

### 🛒 Carrito de Compras
- **Agregar/eliminar productos** del carrito
- **Control de cantidades** con validación de stock
- **Cálculo automático de totales**
- **Persistencia durante la sesión**

### 📦 Sistema de Pedidos
- **Creación de pedidos** con validación de stock
- **Transacciones atómicas** para garantizar consistencia
- **Historial de pedidos** por usuario
- **Estados de pedido**: Pendiente y Completado

### ⚙️ Panel de Administración
- **Vista de todos los pedidos** del sistema
- **Actualización de estados** de pedidos
- **Eliminación de pedidos** con confirmación
- **Gestión completa del inventario**

## 🚀 Tecnologías Utilizadas

- **Frontend**: React 18 + Vite
- **Base de Datos**: Firebase Firestore
- **Autenticación**: Firebase Authentication
- **Estilos**: Tailwind CSS
- **Estado**: React Context API
- **Enrutamiento**: Navegación por componentes

## 🏗️ Arquitectura

### Estructura de Componentes
```
AppFull.jsx
├── AppProvider (Context)
├── AuthView (Login/Registro)
└── AppContent
    ├── ProductsView (Catálogo)
    ├── CartView (Carrito)
    ├── OrdersView (Historial)
    └── AdminDashboardView (Administración)
```

### Base de Datos Firebase
```
/artifacts/{appId}/public/data/
├── productos/          # Colección de productos
│   ├── {id}: {        # Documento de producto
│       nombre: string,
│       descripcion: string,
│       precio: number,
│       stock: number
│     }
└── orders/            # Colección de pedidos
    ├── {id}: {        # Documento de pedido
        productos: array,
        estado: string,
        fecha: timestamp,
        userId: string
      }
```

## 🔧 Instalación y Configuración

### Prerrequisitos
- Node.js 16+ 
- Cuenta de Firebase

### Pasos de Instalación
```bash
# Clonar el repositorio
git clone [url-del-repositorio]

# Instalar dependencias
cd actividad_4_pedido
npm install

# Configurar Firebase
# 1. Crear proyecto en Firebase Console
# 2. Habilitar Authentication y Firestore
# 3. Actualizar firebaseConfig en AppFull.jsx
```

### Configuración de Firebase
```javascript
const firebaseConfig = {
  apiKey: 'tu-api-key',
  authDomain: 'tu-proyecto.firebaseapp.com',
  projectId: 'tu-proyecto-id',
  storageBucket: 'tu-proyecto.firebasestorage.app',
  messagingSenderId: 'tu-sender-id',
  appId: 'tu-app-id',
  measurementId: 'tu-measurement-id'
}
```

## 📱 Funcionalidades por Rol

### 👤 Usuario Cliente
- Ver catálogo de productos
- Agregar productos al carrito
- Gestionar cantidades en el carrito
- Realizar pedidos
- Ver historial de pedidos personales

### 🔑 Usuario Administrador
- Todas las funcionalidades de cliente
- Panel de administración completo
- Gestión de todos los pedidos del sistema
- Actualización de estados de pedidos
- Eliminación de pedidos

## 🎨 Características de UI/UX

- **Diseño responsive** para móviles y desktop
- **Tema oscuro** en header y navegación
- **Colores naranjas** para elementos principales
- **Animaciones suaves** en hover y transiciones
- **Iconos emoji** para mejor usabilidad
- **Mensajes de feedback** para todas las acciones

## 🔒 Seguridad

- **Autenticación robusta** con Firebase
- **Validación de stock** antes de procesar pedidos
- **Transacciones atómicas** para operaciones críticas
- **Control de acceso** basado en roles
- **Validación de datos** en frontend y backend

## 📊 Gestión de Estado

- **Context API** para estado global
- **Estado local** para componentes específicos
- **Sincronización en tiempo real** con Firestore
- **Manejo de errores** centralizado
- **Estados de carga** para mejor UX

## 🚀 Despliegue

### Firebase Hosting
```bash
# Instalar Firebase CLI
npm install -g firebase-tools

# Inicializar proyecto
firebase init hosting

# Construir y desplegar
npm run build
firebase deploy
```

### Variables de Entorno
```bash
# .env.local
VITE_FIREBASE_API_KEY=tu-api-key
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
```

## 🐛 Solución de Problemas

### Productos Duplicados
- **Problema**: Productos se duplican en recargas
- **Solución**: Eliminación automática por ID de documento
- **Implementación**: Uso de Map para garantizar unicidad

### Autenticación
- **Problema**: Sesiones que se pierden
- **Solución**: Tokens personalizados y persistencia
- **Implementación**: onAuthStateChanged de Firebase

## 📈 Mejoras Futuras

- [ ] **Sistema de notificaciones** push
- [ ] **Filtros y búsqueda** de productos
- [ ] **Paginación** para catálogos grandes
- [ ] **Sistema de reseñas** y calificaciones
- [ ] **Integración con pasarelas de pago**
- [ ] **Dashboard con estadísticas** en tiempo real
- [ ] **Sistema de cupones** y descuentos
- [ ] **Exportación de datos** a Excel/PDF

## 👥 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 📞 Soporte

Para soporte técnico o preguntas:
- Crear un issue en el repositorio
- Contactar al equipo de desarrollo
- Revisar la documentación de Firebase

---

**Desarrollado con ❤️ usando React + Firebase**

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
