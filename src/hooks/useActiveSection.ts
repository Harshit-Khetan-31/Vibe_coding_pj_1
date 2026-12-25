import { useEffect, useState } from 'react'

export function useActiveSection<T extends string>(ids: T[]): T {
  const [activeId, setActiveId] = useState(ids[0])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((e) => e.isIntersecting)
        if (reached) setActiveId(reached.target.id as T)
      },
      // whichever section crosses the middle of the screen: a line, not a band,
      // so a section made tall by an open project still counts
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    )

    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [ids])

  return activeId
}
