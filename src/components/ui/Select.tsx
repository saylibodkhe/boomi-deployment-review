import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search, X } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'

export interface SelectOption {
  value: string
  label: string
  subtitle?: string
  isGroupHeader?: boolean  // Marks this as a non-selectable section header
  indent?: boolean         // Indents the item for visual hierarchy
}

interface SelectProps {
  options: SelectOption[]
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  label?: string
  searchable?: boolean
  isLoading?: boolean
  error?: string
  disabled?: boolean
}

export const Select = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option...',
  label,
  searchable = true,
  isLoading = false,
  error,
  disabled = false,
}: SelectProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 200)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Filter options based on search
  const filteredOptions = searchable
    ? options.filter(
        (option) =>
          option.isGroupHeader ||  // Always keep headers
          option.label.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          option.subtitle?.toLowerCase().includes(debouncedSearch.toLowerCase())
      )
    : options

  // Get selected option
  const selectedOption = options.find((opt) => opt.value === value)

  const handleSelect = (option: SelectOption) => {
    if (option.isGroupHeader) return  // Don't allow selection of headers
    onChange(option.value)
    setIsOpen(false)
    setSearchQuery('')
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange(null)
    setSearchQuery('')
  }

  return (
    <div className="w-full" ref={containerRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}

      <div className="relative">
        {/* Selected value / dropdown trigger */}
        <button
          type="button"
          onClick={() => !disabled && !isLoading && setIsOpen(!isOpen)}
          disabled={disabled || isLoading}
          className={`
            w-full flex items-center justify-between px-4 py-2 text-left
            bg-white border rounded-lg shadow-sm
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
            transition-colors
            ${
              error
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-300'
            }
            ${disabled || isLoading ? 'bg-gray-100 cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-gray-400'}
          `}
        >
          <span className={selectedOption ? 'text-gray-900' : 'text-gray-500'}>
            {isLoading
              ? 'Loading...'
              : selectedOption
              ? selectedOption.label
              : placeholder}
          </span>

          <div className="flex items-center gap-2">
            {selectedOption && !disabled && !isLoading && (
              <X
                size={16}
                className="text-gray-400 hover:text-gray-600"
                onClick={handleClear}
              />
            )}
            <ChevronDown
              size={20}
              className={`text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`}
            />
          </div>
        </button>

        {/* Dropdown */}
        {isOpen && !disabled && !isLoading && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg overflow-hidden">
            {searchable && (
              <div className="p-2 border-b border-gray-200">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search..."
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </div>
            )}

            <div className="overflow-y-auto max-h-48 py-1">
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500 text-center">
                  No options found
                </div>
              ) : (
                <>
                  {filteredOptions.map((option) =>
                    option.isGroupHeader ? (
                      <div
                        key={option.value}
                        className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-50 border-b border-gray-200 cursor-default"
                      >
                        {option.label}
                      </div>
                    ) : (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleSelect(option)}
                        className={`
                          w-full ${option.indent ? 'pl-8 pr-4' : 'px-4'} py-2 text-left hover:bg-gray-100
                          transition-colors
                          ${option.value === value ? 'bg-blue-50 text-blue-700' : 'text-gray-900'}
                        `}
                      >
                        <div className="font-medium text-sm">{option.label}</div>
                        {option.subtitle && (
                          <div className="text-xs text-gray-500 mt-0.5">
                            {option.subtitle}
                          </div>
                        )}
                      </button>
                    )
                  )}
                  <div key="spacer" className="h-2" />
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
