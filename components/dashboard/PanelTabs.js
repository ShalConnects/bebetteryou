'use client'

import { useState } from 'react'
import { tabItem, tabList } from '@/components/ui/tabs'

/** In-panel tabs over server-rendered content: `tabs` = [[label, node], …]. */
export default function PanelTabs({ tabs }) {
  const [on, setOn] = useState(0)
  return (
    <div className="space-y-4">
      <div className={tabList}>
        {tabs.map(([label], i) => (
          <button key={label} type="button" className={tabItem(i === on)} onClick={() => setOn(i)}>
            {label}
          </button>
        ))}
      </div>
      {tabs[on][1]}
    </div>
  )
}
