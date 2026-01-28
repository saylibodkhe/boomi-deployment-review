import { useState, KeyboardEvent, ReactNode } from 'react'

export interface Tab {
  id: string
  label: string
  content: ReactNode
  icon?: ReactNode
  disabled?: boolean
}

interface TabsProps {
  tabs: Tab[]
  defaultActiveTab?: string
  activeTab?: string
  onTabChange?: (tabId: string) => void
  variant?: 'default' | 'pills' | 'underline'
  className?: string
}

export const Tabs = ({
  tabs,
  defaultActiveTab,
  activeTab: controlledActiveTab,
  onTabChange,
  variant = 'underline',
  className = '',
}: TabsProps) => {
  const [internalActiveTab, setInternalActiveTab] = useState(
    defaultActiveTab || tabs[0]?.id || ''
  )

  // Use controlled value if provided, otherwise use internal state
  const activeTab = controlledActiveTab ?? internalActiveTab

  const handleTabClick = (tabId: string, disabled?: boolean) => {
    if (disabled) return

    if (controlledActiveTab === undefined) {
      setInternalActiveTab(tabId)
    }
    onTabChange?.(tabId)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const enabledTabs = tabs.filter((tab) => !tab.disabled)
    const currentIndex = enabledTabs.findIndex((tab) => tab.id === activeTab)

    let targetIndex: number | null = null

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        targetIndex = currentIndex > 0 ? currentIndex - 1 : enabledTabs.length - 1
        break
      case 'ArrowRight':
        event.preventDefault()
        targetIndex = currentIndex < enabledTabs.length - 1 ? currentIndex + 1 : 0
        break
      case 'Home':
        event.preventDefault()
        targetIndex = 0
        break
      case 'End':
        event.preventDefault()
        targetIndex = enabledTabs.length - 1
        break
      default:
        return
    }

    if (targetIndex !== null) {
      const targetTab = enabledTabs[targetIndex]
      if (targetTab) {
        handleTabClick(targetTab.id)
      }
    }
  }

  const baseTabStyles =
    'inline-flex items-center gap-2 px-4 py-2 font-medium text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'

  const variantStyles = {
    default: {
      tab: 'border-b-2 border-transparent hover:border-gray-300',
      active: 'border-blue-600 text-blue-600',
      inactive: 'text-gray-600 hover:text-gray-900',
    },
    pills: {
      tab: 'rounded-lg',
      active: 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md',
      inactive: 'text-gray-600 hover:bg-gray-100',
    },
    underline: {
      tab: 'border-b-2 border-transparent',
      active:
        'border-blue-600 text-blue-600 font-semibold',
      inactive: 'text-gray-600 hover:text-gray-900 hover:border-gray-300',
    },
  }

  const currentVariant = variantStyles[variant]
  const activeTabData = tabs.find((tab) => tab.id === activeTab)

  return (
    <div className={className}>
      {/* Tab Navigation */}
      <div
        role="tablist"
        className="flex border-b border-gray-200"
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => handleTabClick(tab.id, tab.disabled)}
              className={`
                ${baseTabStyles}
                ${currentVariant.tab}
                ${isActive ? currentVariant.active : currentVariant.inactive}
              `}
            >
              {tab.icon && <span className="flex-shrink-0">{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTabData && (
        <div
          role="tabpanel"
          id={`tabpanel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          tabIndex={0}
          className="mt-6 focus:outline-none"
        >
          {activeTabData.content}
        </div>
      )}
    </div>
  )
}
