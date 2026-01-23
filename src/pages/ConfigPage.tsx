import { useNavigate } from 'react-router-dom'
import { ConfigForm } from '@/components/forms/ConfigForm'
import { Settings, Sparkles, Shield, Zap } from 'lucide-react'

export const ConfigPage = () => {
  const navigate = useNavigate()

  const handleSuccess = () => {
    navigate('/comparison')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-indigo-400/20 to-pink-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-md w-full relative z-10">
        {/* Header Section */}
        <div className="text-center mb-8 space-y-4">
          {/* Icon with gradient and glow */}
          <div className="relative inline-flex items-center justify-center mb-2">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur-xl opacity-50 animate-pulse"></div>
            <div className="relative flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300">
              <Settings className="w-10 h-10 text-white animate-spin-slow" style={{ animation: 'spin 8s linear infinite' }} />
            </div>
          </div>

          {/* Title with gradient text */}
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-3">
              Boomi Deployment Review
            </h1>
            <p className="text-lg text-gray-700 font-medium">
              Compare packaged components between environments
            </p>
          </div>

          {/* Feature badges */}
          <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span>Fast</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-green-500" />
              <span>Secure</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-500" />
              <span>Modern</span>
            </div>
          </div>
        </div>

        {/* Main Card with glass morphism effect */}
        <div className="relative">
          {/* Glow effect behind card */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-2xl blur-2xl"></div>

          {/* Main card */}
          <div className="relative bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 p-8 transform hover:scale-[1.01] transition-all duration-300">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Configure API Credentials
              </h2>
              <p className="text-sm text-gray-600">
                Enter your Boomi API credentials to get started
              </p>
            </div>

            <ConfigForm onSuccess={handleSuccess} />
          </div>
        </div>

        {/* Security notice with better styling */}
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full border border-gray-200/50 shadow-sm">
            <Shield className="w-4 h-4 text-green-600" />
            <p className="text-xs text-gray-700 font-medium">
              End-to-end encrypted • Stored locally • Never shared
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  )
}
