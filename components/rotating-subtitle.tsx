"use client"

import { useState, useEffect } from "react"

const subtitles = ["Software Engineer", "Fullstack Developer", "Cybersecurity Enthusiast"]

export function RotatingSubtitle() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isChanging, setIsChanging] = useState(false)

  useEffect(() => {
    const interval = setInterval(() => {
      setIsChanging(true)
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % subtitles.length)
        setIsChanging(false)
      }, 200)
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
      <span
        className="inline-block min-w-[280px] transition-all duration-300"
        style={{
          filter: isChanging ? "blur(8px)" : "blur(0px)",
          opacity: isChanging ? 0.5 : 1,
        }}
      >
        {subtitles[currentIndex]}
      </span>
    </div>
  )
}
