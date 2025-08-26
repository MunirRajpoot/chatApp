
import './App.css'
import Chat from './components/Chat.jsx'
function App() {

  return (
    <>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <div className="max-w-2xl mx-auto p-6">
          <h1 className="text-2xl font-bold text-center mb-4">MERN Socket.IO Chat</h1>
         <Chat/>
        </div>
      </div>
    </>
  )
}

export default App
