import { CATEGORY_STYLES } from '@/lib/calendarStyles'

export function Legend() {
  const categories = ['Community', 'Sports', 'Youth', 'Senior']

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      {categories.map((cat) => {
        const style = CATEGORY_STYLES[cat]
        return (
          <div key={cat} className="flex items-center gap-1.5">
            <div className={`h-3 w-3 rounded-sm border ${style.bg} ${style.border}`} />
            <span className="text-neutral-600 dark:text-neutral-400">{cat}</span>
          </div>
        )
      })}
    </div>
  )
}
