import { useState, useEffect, useCallback, createContext, useContext } from 'react'
import './App.css'
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithCustomToken,
  signOut,
} from 'firebase/auth'
import {
  getFirestore,
  collection,
  onSnapshot,
  doc,
  setDoc,
  runTransaction,
  query,
  where,
  deleteDoc,
} from 'firebase/firestore'

// Variables inyectadas por Canvas si existen
// eslint-disable-next-line no-undef
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id'
// eslint-disable-next-line no-undef
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null

// Configuración real de Firebase (usa la tuya)
const firebaseConfig = {
  apiKey: 'AIzaSyCpabBXDqkXv9gFZCageIp1yHG0dQLhheU',
  authDomain: 'actividad-4-pedidos.firebaseapp.com',
  projectId: 'actividad-4-pedidos',
  storageBucket: 'actividad-4-pedidos.firebasestorage.app',
  messagingSenderId: '855382034018',
  appId: '1:855382034018:web:3e4b6691ebbbefa78ff33b',
  measurementId: 'G-1YX828ZQSB',
}

// Contexto global de la aplicación
const AppContext = createContext()

const AppProvider = ({ children }) => {
  const [db, setDb] = useState(null)
  const [auth, setAuth] = useState(null)
  const [user, setUser] = useState(null)
  const [userId, setUserId] = useState(null)
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [isAuthReady, setIsAuthReady] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [userRole, setUserRole] = useState('client')

  useEffect(() => {
    try {
      const app = initializeApp(firebaseConfig)
      const firestore = getFirestore(app)
      const authInstance = getAuth(app)
      setDb(firestore)
      setAuth(authInstance)

      const unsubscribe = onAuthStateChanged(authInstance, async (authUser) => {
        if (authUser) {
          setUser(authUser)
          setUserId(authUser.uid)
          if (authUser.email === 'admin@example.com') {
            setUserRole('admin')
          } else {
            setUserRole('client')
          }
        } else if (initialAuthToken) {
          try {
            const userCredential = await signInWithCustomToken(authInstance, initialAuthToken)
            setUser(userCredential.user)
            setUserId(userCredential.user.uid)
            setUserRole('client')
          } catch (e) {
            console.error('Error al iniciar sesión con token personalizado:', e)
            setUser(null)
            setUserId(null)
            setUserRole('client')
          }
        } else {
          setUser(null)
          setUserId(null)
          setUserRole('client')
        }
        setIsAuthReady(true)
        setIsLoading(false)
      })

      return () => unsubscribe()
    } catch (e) {
      console.error('Error al inicializar Firebase:', e)
      setError('Error al inicializar la aplicación. Por favor, intente de nuevo más tarde.')
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (db && userId) {
      const productsRef = collection(db, `/artifacts/${appId}/public/data/productos`)
      const unsubscribeProducts = onSnapshot(
        productsRef,
        (snapshot) => {
          const productList = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))

          // 🔹 Elimina duplicados por ID (más seguro)
          const uniqueProducts = Array.from(
            new Map(productList.map((item) => [item.id, item])).values()
          )

          setProducts(uniqueProducts)
          setIsLoading(false)
        },
        (err) => {
          console.error('Error al obtener productos:', err)
          setError('No se pudieron cargar los productos.')
        },
      )

      let unsubscribeOrders
      const ordersCol = collection(db, `/artifacts/${appId}/public/data/orders`)
      if (userRole === 'admin') {
        unsubscribeOrders = onSnapshot(
          ordersCol,
          (snapshot) => {
            const ordersData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
            setOrders(ordersData)
          },
          (err) => {
            console.error('Error al obtener pedidos:', err)
            setError('No se pudo cargar el historial de pedidos.')
          },
        )
      } else {
        const q = query(ordersCol, where('userId', '==', userId))
        unsubscribeOrders = onSnapshot(
          q,
          (snapshot) => {
            const ordersData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
            setOrders(ordersData)
          },
          (err) => {
            console.error('Error al obtener pedidos:', err)
            setError('No se pudo cargar el historial de pedidos.')
          },
        )
      }

      return () => {
        unsubscribeProducts()
        if (unsubscribeOrders) unsubscribeOrders()
      }
    }
  }, [db, userId, userRole])

  const value = {
    db,
    auth,
    user,
    userId,
    products,
    orders,
    isAuthReady,
    isLoading,
    error,
    userRole,
    setUserRole,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

const useAppContext = () => useContext(AppContext)

const AuthView = () => {
  const { auth } = useAppContext()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState(null)
  const [isLoginView, setIsLoginView] = useState(true)

  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthError(null)
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch (e) {
      setAuthError('Error de inicio de sesión. Verifique su correo y contraseña.')
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setAuthError(null)
    try {
      await createUserWithEmailAndPassword(auth, email, password)
    } catch (e) {
      setAuthError('Error al registrar. Intente con un correo y contraseña diferentes.')
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-3xl font-bold text-gray-800 text-center mb-6">
          {isLoginView ? 'Iniciar Sesión' : 'Crear Cuenta'}
        </h2>
        <form onSubmit={isLoginView ? handleLogin : handleSignup} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Correo electrónico"
            required
            className="w-full p-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña"
            required
            className="w-full p-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          {authError && <p className="text-red-500 text-sm text-center">{authError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-orange-600 text-white font-bold text-lg hover:bg-orange-700 transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
          >
            {isLoginView ? 'Iniciar Sesión' : 'Crear Cuenta'}
          </button>
        </form>
        <p className="mt-4 text-center text-gray-600">
          {isLoginView ? '¿No tienes una cuenta?' : '¿Ya tienes una cuenta?'}
          <button
            onClick={() => setIsLoginView(!isLoginView)}
            className="ml-2 font-semibold text-orange-600 hover:underline"
          >
            {isLoginView ? 'Regístrate' : 'Inicia Sesión'}
          </button>
        </p>
      </div>
    </div>
  )
}

const AppContent = () => {
  const { user, userRole, isLoading, isAuthReady, error, db, products, orders, auth } = useAppContext()
  const [cart, setCart] = useState({})
  const [view, setView] = useState('products')
  const [message, setMessage] = useState(null)
  const [isProcessingOrder, setIsProcessingOrder] = useState(false)

  const handleSignOut = async () => {
    try {
      await signOut(auth)
      setMessage({ type: 'success', text: 'Sesión cerrada exitosamente' })
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
      setMessage({ type: 'error', text: 'Error al cerrar sesión' })
    }
  }

  const getProductById = (productId) => products.find((p) => p.id === productId)

  const addToCart = (productId, quantity = 1) => {
    const product = getProductById(productId)
    if (!product || product.stock <= 0) {
      setMessage({ type: 'error', text: 'Producto agotado.' })
      return
    }
    if (cart[productId] && cart[productId].quantity + quantity > product.stock) {
      setMessage({ type: 'error', text: 'No hay suficiente stock para añadir más.' })
      return
    }
    setCart((prevCart) => {
      const newCart = { ...prevCart }
      newCart[productId] = {
        product,
        quantity: (newCart[productId] ? newCart[productId].quantity : 0) + quantity,
      }
      setMessage({ type: 'success', text: 'Producto añadido al carrito.' })
      return newCart
    })
  }

  const updateCartQuantity = (productId, newQuantity) => {
    const product = getProductById(productId)
    if (newQuantity > product.stock) {
      setMessage({ type: 'error', text: 'No hay suficiente stock.' })
      return
    }
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }
    setCart((prevCart) => ({
      ...prevCart,
      [productId]: {
        ...prevCart[productId],
        quantity: newQuantity,
      },
    }))
  }

  const removeFromCart = (productId) => {
    setCart((prevCart) => {
      const newCart = { ...prevCart }
      delete newCart[productId]
      setMessage({ type: 'success', text: 'Producto eliminado del carrito.' })
      return newCart
    })
  }

  const placeOrder = async (orderDetails) => {
    if (!db || !user) {
      throw new Error('No se ha inicializado la base de datos o el usuario.')
    }
    const orderRef = doc(collection(db, `/artifacts/${appId}/public/data/orders`))
    const productsToUpdate = orderDetails.map((item) => ({
      ref: doc(db, `/artifacts/${appId}/public/data/productos`, item.productId),
      quantity: item.quantity,
    }))

    await runTransaction(db, async (transaction) => {
      const productDocs = await Promise.all(productsToUpdate.map((item) => transaction.get(item.ref)))
      for (let i = 0; i < productDocs.length; i++) {
        const productDoc = productDocs[i]
        if (!productDoc.exists()) {
          throw new Error('Uno de los productos ya no existe.')
        }
        const currentStock = productDoc.data().stock
        const requestedQuantity = productsToUpdate[i].quantity
        if (currentStock < requestedQuantity) {
          throw new Error(`Stock insuficiente para ${productDoc.data().nombre}. Solo hay ${currentStock} disponibles.`)
        }
      }

      transaction.set(orderRef, {
        productos: orderDetails,
        estado: 'Pendiente',
        fecha: new Date(),
        userId: user.uid,
      })

      for (let i = 0; i < productDocs.length; i++) {
        const productRef = productsToUpdate[i].ref
        const requestedQuantity = productsToUpdate[i].quantity
        const newStock = productDocs[i].data().stock - requestedQuantity
        transaction.update(productRef, { stock: newStock })
      }
    })
  }

  const handlePlaceOrder = async () => {
    if (isProcessingOrder || Object.keys(cart).length === 0) {
      setMessage({ type: 'error', text: 'El carrito está vacío.' })
      return
    }
    setIsProcessingOrder(true)
    const orderDetails = Object.values(cart).map((item) => ({
      productId: item.product.id,
      name: item.product.nombre,
      price: item.product.precio,
      quantity: item.quantity,
    }))
    try {
      await placeOrder(orderDetails)
      setCart({})
      setMessage({ type: 'success', text: '¡Pedido realizado con éxito!' })
      setView('orders')
    } catch (e) {
      console.error('Error al procesar el pedido:', e)
      setMessage({ type: 'error', text: e.message || 'Error al procesar el pedido.' })
    } finally {
      setIsProcessingOrder(false)
    }
  }


  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [message])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-xl font-medium text-gray-700">Cargando...</div>
      </div>
    )
  }
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 text-red-500 font-bold p-4 text-center">
        {error}
      </div>
    )
  }
  if (!user) {
    return <AuthView />
  }

  const ProductsView = () => (
    <div className="p-4 sm:p-8 space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 text-center">Catálogo de Productos</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 transform hover:-translate-y-1 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{product.nombre}</h3>
              <p className="text-gray-600 text-sm mb-4">{product.descripcion}</p>
              <div className="flex justify-between items-center mb-4">
                <span className="text-2xl font-bold text-orange-600">${product.precio.toFixed(2)}</span>
                <span className={`text-sm font-medium ${product.stock > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  Stock: {product.stock}
                </span>
              </div>
            </div>
            <button
              onClick={() => addToCart(product.id)}
              disabled={product.stock <= 0}
              className={`w-full py-3 rounded-lg font-medium transition-all duration-200 ${
                product.stock > 0
                  ? 'bg-orange-600 text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2'
                  : 'bg-gray-400 text-gray-600 cursor-not-allowed'
              }`}
            >
              🛒 Añadir al Carrito
            </button>
          </div>
        ))}
      </div>
    </div>
  )

  const CartView = () => (
    <div className="p-4 sm:p-8 space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 text-center">Mi Carrito 🛒</h2>
      {Object.keys(cart).length === 0 ? (
        <p className="text-center text-gray-600">El carrito está vacío.</p>
      ) : (
        <>
          <div className="space-y-4">
            {Object.values(cart).map((item) => (
              <div key={item.product.id} className="bg-white p-4 rounded-xl shadow flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-semibold text-lg text-gray-900">{item.product.nombre}</h4>
                  <p className="text-gray-600">Cantidad: {item.quantity}</p>
                  <p className="text-orange-600 font-bold">${(item.product.precio * item.quantity).toFixed(2)}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                    className="p-2 rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors"
                  >
                    ➖
                  </button>
                  <button
                    onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                    className="p-2 rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors"
                  >
                    ➕
                  </button>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-2 rounded-full bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between items-center text-xl font-bold text-gray-900 mt-6 pt-4 border-t border-gray-200">
            <span>Total:</span>
            <span>
              ${Object.values(cart)
                .reduce((total, item) => total + item.product.precio * item.quantity, 0)
                .toFixed(2)}
            </span>
          </div>
          <button
            onClick={handlePlaceOrder}
            disabled={isProcessingOrder || Object.keys(cart).length === 0}
            className={`w-full py-3 rounded-lg font-bold text-lg mt-6 transition-colors duración-200 ${
              isProcessingOrder
                ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                : 'bg-orange-600 text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2'
            }`}
          >
            {isProcessingOrder ? 'Procesando...' : 'Realizar Pedido'}
          </button>
        </>
      )}
    </div>
  )

  const OrdersView = () => (
    <div className="p-4 sm:p-8 space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 text-center">Historial de Pedidos 📜</h2>
      {orders.length === 0 ? (
        <p className="text-center text-gray-600">No tienes pedidos anteriores.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-6 rounded-xl shadow">
              <div className="flex justify-between items-center mb-2">
                <span className={`text-sm font-medium ${order.estado === 'Pendiente' ? 'text-yellow-500' : 'text-green-500'}`}>
                  {order.estado}
                </span>
                <span className="text-xs text-gray-400">{new Date(order.fecha.seconds * 1000).toLocaleDateString()}</span>
              </div>
              <ul className="border-t border-gray-200 pt-4">
                {order.productos.map((item, index) => (
                  <li key={index} className="flex justify-between text-gray-700 mb-1">
                    <span>
                      {item.name} (x{item.quantity})
                    </span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const AdminDashboardView = () => {
    const { db, orders } = useAppContext()
    const [message, setMessage] = useState(null)

    const updateOrderStatus = async (orderId, newStatus) => {
      try {
        const orderRef = doc(db, `/artifacts/${appId}/public/data/orders`, orderId)
        await setDoc(orderRef, { estado: newStatus }, { merge: true })
        setMessage({ type: 'success', text: `Pedido #${orderId} actualizado a "${newStatus}".` })
      } catch (e) {
        setMessage({ type: 'error', text: 'Error al actualizar el estado.' })
      }
    }

    const deleteOrder = async (orderId) => {
      if (window.confirm('¿Estás seguro de que quieres eliminar este pedido? Esta acción es irreversible.')) {
        try {
          const orderRef = doc(db, `/artifacts/${appId}/public/data/orders`, orderId)
          await deleteDoc(orderRef)
          setMessage({ type: 'success', text: `Pedido #${orderId} eliminado con éxito.` })
        } catch (e) {
          setMessage({ type: 'error', text: 'Error al eliminar el pedido.' })
        }
      }
    }

    useEffect(() => {
      if (message) {
        const timer = setTimeout(() => {
          setMessage(null)
        }, 3000)
        return () => clearTimeout(timer)
      }
    }, [message])

    return (
      <div className="p-4 sm:p-8 space-y-6">
        <h2 className="text-3xl font-bold text-gray-800 text-center">Panel de Administración ⚙️</h2>
        {message && (
          <div className={`p-4 rounded-lg text-center font-semibold ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {message.text}
          </div>
        )}
        {orders.length === 0 ? (
          <p className="text-center text-gray-600">No hay pedidos para mostrar.</p>
        ) : (
          <div className="overflow-x-auto bg-white rounded-xl shadow-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID de Pedido</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuario</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{order.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate" title={order.userId}>{order.userId}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(order.fecha.seconds * 1000).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${order.productos.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${order.estado === 'Pendiente' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>{order.estado}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <button onClick={() => updateOrderStatus(order.id, 'Completado')} className="text-indigo-600 hover:text-indigo-900">Completado</button>
                      <button onClick={() => deleteOrder(order.id)} className="text-red-600 hover:text-red-900">Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-gray-50 min-h-screen text-gray-800 font-sans p-2">
      <div className="max-w-4xl mx-auto bg-gray-100 rounded-xl shadow-2xl overflow-hidden mt-6">
        <header className="bg-gray-800 text-white p-4 sm:p-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Gestión de Pedidos
              {userRole === 'admin' && <span className="text-lg block mt-1">(Modo Administrador)</span>}
            </h1>
            <button
              onClick={handleSignOut}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              🚪 Cerrar Sesión
            </button>
          </div>
        </header>
        {message && (
          <div className={`p-4 text-center ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            <p className="font-semibold">{message.text}</p>
          </div>
        )}
        <main className="p-4">
          {userRole === 'admin' ? (
            <AdminDashboardView />
          ) : (
            <>
              <nav className="bg-gray-700 p-2 sm:p-3 text-white flex justify-around rounded-lg mb-4">
                <button
                  onClick={() => setView('products')}
                  className={`flex items-center space-x-2 py-2 px-3 sm:px-6 rounded-lg transition-colors duration-200 ${
                    view === 'products' ? 'bg-gray-800' : 'hover:bg-gray-600'
                  }`}
                >
                  🛒
                  <span className="hidden sm:inline">Productos</span>
                </button>
                <button
                  onClick={() => setView('cart')}
                  className={`flex items-center space-x-2 py-2 px-3 sm:px-6 rounded-lg transition-colors duration-200 ${
                    view === 'cart' ? 'bg-gray-800' : 'hover:bg-gray-600'
                  }`}
                >
                  🛒
                  <span className="hidden sm:inline">Carrito ({Object.keys(cart).length})</span>
                </button>
                <button
                  onClick={() => setView('orders')}
                  className={`flex items-center space-x-2 py-2 px-3 sm:px-6 rounded-lg transition-colors duration-200 ${
                    view === 'orders' ? 'bg-gray-800' : 'hover:bg-gray-600'
                  }`}
                >
                  📜
                  <span className="hidden sm:inline">Pedidos</span>
                </button>
              </nav>
              {view === 'products' && <ProductsView />}
              {view === 'cart' && <CartView />}
              {view === 'orders' && <OrdersView />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}

const App = () => (
  <AppProvider>
    <AppContent />
  </AppProvider>
)

export default App



