import { PropertyChange } from '@/types/diff'
import { ArrowRight, Copy } from 'lucide-react'
import { useState } from 'react'

interface DiffDetailProps {
  changes: PropertyChange[]
}

export const DiffDetail = ({ changes }: DiffDetailProps) => {
  const [copiedProperty, setCopiedProperty] = useState<string | null>(null)

  const copyToClipboard = (text: string, property: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedProperty(property)
      setTimeout(() => setCopiedProperty(null), 2000)
    })
  }

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'null'
    }
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2)
    }
    return String(value)
  }

  return (
    <div className="py-4 space-y-3">
      {changes.map((change, index) => (
        <div
          key={`${change.property}-${index}`}
          className="bg-white rounded-lg border border-gray-200 p-4"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-gray-900">
                {change.property}
              </h4>
              {change.changeType && (
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    change.changeType === 'added'
                      ? 'bg-diff-added-100 text-diff-added-700'
                      : change.changeType === 'removed'
                      ? 'bg-diff-removed-100 text-diff-removed-700'
                      : 'bg-diff-modified-100 text-diff-modified-700'
                  }`}
                >
                  {change.changeType}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Old value */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-600 uppercase">
                  Old Value
                </span>
                <button
                  onClick={() =>
                    copyToClipboard(
                      formatValue(change.oldValue),
                      `${change.property}-old`
                    )
                  }
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Copy old value"
                >
                  {copiedProperty === `${change.property}-old` ? (
                    <span className="text-xs text-green-600">Copied!</span>
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
              <pre className="text-xs bg-red-50 border border-red-200 rounded p-2 overflow-x-auto">
                {formatValue(change.oldValue)}
              </pre>
            </div>

            {/* Arrow */}
            <div className="hidden md:flex items-center justify-center">
              <ArrowRight size={20} className="text-gray-400" />
            </div>

            {/* New value */}
            <div className="md:col-start-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-600 uppercase">
                  New Value
                </span>
                <button
                  onClick={() =>
                    copyToClipboard(
                      formatValue(change.newValue),
                      `${change.property}-new`
                    )
                  }
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Copy new value"
                >
                  {copiedProperty === `${change.property}-new` ? (
                    <span className="text-xs text-green-600">Copied!</span>
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
              <pre className="text-xs bg-green-50 border border-green-200 rounded p-2 overflow-x-auto">
                {formatValue(change.newValue)}
              </pre>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
