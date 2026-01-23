import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '@/store/authStore'
import { testConnection } from '@/services/boomi/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react'

const configSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  apiToken: z.string().min(1, 'API token is required'),
  accountId: z
    .string()
    .min(1, 'Account ID is required')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Account ID contains invalid characters'),
})

type ConfigFormData = z.infer<typeof configSchema>

interface ConfigFormProps {
  onSuccess?: () => void
}

export const ConfigForm = ({ onSuccess }: ConfigFormProps) => {
  const [showPassword, setShowPassword] = useState(false)
  const [testStatus, setTestStatus] = useState<
    'idle' | 'testing' | 'success' | 'error'
  >('idle')
  const [testMessage, setTestMessage] = useState('')

  const { setCredentials } = useAuthStore()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ConfigFormData>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      username: '',
      apiToken: '',
      accountId: '',
    },
  })

  const onSubmit = async (data: ConfigFormData) => {
    setTestStatus('testing')
    setTestMessage('')

    // Construct the base URL from account ID
    const baseUrl = `https://api.boomi.com/api/rest/v1/${data.accountId}`

    // Set credentials in store
    setCredentials({
      username: "BOOMI_TOKEN." + data.username,
      apiToken: data.apiToken,
      accountId: data.accountId,
      baseUrl: baseUrl,
    })

    // Test the connection
    try {
      const isConnected = await testConnection()

      if (isConnected) {
        setTestStatus('success')
        setTestMessage('Connection successful!')

        // Call success callback after a short delay
        setTimeout(() => {
          onSuccess?.()
        }, 1000)
      } else {
        setTestStatus('error')
        setTestMessage(
          'Connection failed. Please check your credentials and try again.'
        )
        // Clear credentials on failure
        useAuthStore.getState().clearCredentials()
      }
    } catch (error) {
      setTestStatus('error')
      setTestMessage(
        error instanceof Error ? error.message : 'Connection test failed'
      )
      // Clear credentials on error
      useAuthStore.getState().clearCredentials()
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Input
        label="Username"
        type="text"
        placeholder="your.email@example.com"
        error={errors.username?.message}
        {...register('username')}
      />

      <div className="relative">
        <Input
          label="API Token"
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your Boomi API token"
          error={errors.apiToken?.message}
          helperText="Your API token will be stored securely in your browser"
          {...register('apiToken')}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-4 top-11 text-gray-400 hover:text-gray-700 transition-colors p-1 rounded-lg hover:bg-gray-100"
          title={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      <Input
        label="Account ID"
        type="text"
        placeholder="boomi_account-ID"
        error={errors.accountId?.message}
        helperText="Your Boomi account ID (example: boomi_adambedenbaugh-WI542T)"
        {...register('accountId')}
      />

      {testStatus !== 'idle' && (
        <div
          className={`flex items-center gap-3 p-4 rounded-xl border animate-in fade-in slide-in-from-top-2 duration-300 ${
            testStatus === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : testStatus === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className={`flex-shrink-0 ${testStatus === 'success' ? 'animate-bounce' : ''}`}>
            {testStatus === 'success' && <CheckCircle size={22} className="text-green-600" />}
            {testStatus === 'error' && <XCircle size={22} className="text-red-600" />}
            {testStatus === 'testing' && (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
            )}
          </div>
          <span className="text-sm font-semibold flex-1">{testMessage}</span>
        </div>
      )}

      <Button
        type="submit"
        className="w-full"
        isLoading={isSubmitting || testStatus === 'testing'}
        disabled={isSubmitting || testStatus === 'testing'}
      >
        {testStatus === 'testing' ? 'Testing Connection...' : 'Test Connection & Save'}
      </Button>
    </form>
  )
}
