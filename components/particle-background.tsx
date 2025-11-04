"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useRef, useMemo, useEffect, useState } from "react"
import * as THREE from "three"

interface ParticleData {
  velocity: THREE.Vector3
  originalPosition: THREE.Vector3
  sphereAngle: { theta: number; phi: number }
}

function Particles() {
  const particlesRef = useRef<THREE.Points>(null)
  const [scrollData, setScrollData] = useState({
    scrollY: 0,
    activeSection: "",
  })
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [prevMousePos, setPrevMousePos] = useState({ x: 0, y: 0 })
  const particleDataRef = useRef<ParticleData[]>([])
  const explosionProgressRef = useRef(0)
  const sectionElementsRef = useRef<DOMRect[]>([])
  const sphereRotationRef = useRef({ x: 0, y: 0 })

  const particleCount = 1000

  const [positions, colors] = useMemo(() => {
    const positions = new Float32Array(particleCount * 3)
    const colors = new Float32Array(particleCount * 3)
    const particleData: ParticleData[] = []

    for (let i = 0; i < particleCount; i++) {
      // Create sphere distribution
      const radius = 8
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)

      const x = radius * Math.sin(phi) * Math.cos(theta)
      const y = radius * Math.sin(phi) * Math.sin(theta)
      const z = radius * Math.cos(phi)

      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z

      particleData.push({
        velocity: new THREE.Vector3(0, 0, 0),
        originalPosition: new THREE.Vector3(x, y, z),
        sphereAngle: { theta, phi },
      })

      const color = 0.5 + Math.random() * 0.5
      colors[i * 3] = color
      colors[i * 3 + 1] = color
      colors[i * 3 + 2] = color
    }

    particleDataRef.current = particleData
    return [positions, colors]
  }, [])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPrevMousePos(mousePos)
      setMousePos({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      })
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [mousePos])

  useEffect(() => {
    const updateElementPositions = () => {
      const elements = document.querySelectorAll("section, h1, h2, h3, p, a, button")
      const rects: DOMRect[] = []
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          rects.push(rect)
        }
      })
      sectionElementsRef.current = rects
    }

    updateElementPositions()
    window.addEventListener("resize", updateElementPositions)
    return () => window.removeEventListener("resize", updateElementPositions)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setScrollData((prev) => ({
        ...prev,
        scrollY: window.scrollY,
      }))
    }

    const handleSectionChange = (e: CustomEvent) => {
      setScrollData((prev) => ({
        ...prev,
        activeSection: e.detail,
      }))
    }

    window.addEventListener("scroll", handleScroll)
    window.addEventListener("sectionChange" as any, handleSectionChange as any)

    return () => {
      window.removeEventListener("scroll", handleScroll)
      window.removeEventListener("sectionChange" as any, handleSectionChange as any)
    }
  }, [])

  useFrame((state) => {
    if (!particlesRef.current) return

    const positions = particlesRef.current.geometry.attributes.position.array as Float32Array
    const { camera } = state

    const mouseVector = new THREE.Vector3(mousePos.x * 10, mousePos.y * 10, 0)

    switch (scrollData.activeSection) {
      case "intro":
        particlesRef.current.rotation.y = state.clock.elapsedTime * 0.2
        particlesRef.current.rotation.x = state.clock.elapsedTime * 0.1
        particlesRef.current.position.z = -15

        // Reset to sphere formation
        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3
          const original = particleDataRef.current[i].originalPosition
          positions[i3] += (original.x - positions[i3]) * 0.05
          positions[i3 + 1] += (original.y - positions[i3 + 1]) * 0.05
          positions[i3 + 2] += (original.z - positions[i3 + 2]) * 0.05
        }
        explosionProgressRef.current = 0
        break

      case "work":
        explosionProgressRef.current = Math.min(explosionProgressRef.current + 0.015, 1)

        // Zoom in effect - move sphere closer
        particlesRef.current.position.z = -15 + explosionProgressRef.current * 20

        // Continue rotating the sphere
        particlesRef.current.rotation.y += 0.005
        particlesRef.current.rotation.x += 0.003

        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3
          const original = particleDataRef.current[i].originalPosition

          // Expand sphere as it gets closer (zoom in effect)
          const expansionFactor = 1 + explosionProgressRef.current * 2.5

          positions[i3] = original.x * expansionFactor
          positions[i3 + 1] = original.y * expansionFactor
          positions[i3 + 2] = original.z * expansionFactor
        }
        break

      case "thoughts":
        particlesRef.current.position.z = 0
        particlesRef.current.rotation.set(0, 0, 0)

        // Calculate mouse movement direction for sphere rotation
        const mouseDeltaX = mousePos.x - prevMousePos.x
        const mouseDeltaY = mousePos.y - prevMousePos.y

        sphereRotationRef.current.y += mouseDeltaX * 0.5
        sphereRotationRef.current.x += mouseDeltaY * 0.5

        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3
          const particleData = particleDataRef.current[i]

          // Create tight sphere around mouse
          const sphereRadius = 1.5 // Very close sphere
          const { theta, phi } = particleData.sphereAngle

          // Apply rotation based on mouse movement
          const rotatedTheta = theta + sphereRotationRef.current.y + state.clock.elapsedTime * 0.1
          const rotatedPhi = phi + sphereRotationRef.current.x

          // Calculate sphere position around mouse
          const targetX = mouseVector.x + sphereRadius * Math.sin(rotatedPhi) * Math.cos(rotatedTheta)
          const targetY = mouseVector.y + sphereRadius * Math.sin(rotatedPhi) * Math.sin(rotatedTheta)
          const targetZ = sphereRadius * Math.cos(rotatedPhi)

          // Smoothly move particles to target position
          positions[i3] += (targetX - positions[i3]) * 0.1
          positions[i3 + 1] += (targetY - positions[i3 + 1]) * 0.1
          positions[i3 + 2] += (targetZ - positions[i3 + 2]) * 0.1
        }
        break

      case "connect":
        particlesRef.current.position.z = 0
        particlesRef.current.rotation.set(0, 0, 0)

        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3
          const particleData = particleDataRef.current[i]

          // Gravity
          particleData.velocity.y -= 0.005

          // Mouse repulsion
          const dx = positions[i3] - mouseVector.x
          const dy = positions[i3 + 1] - mouseVector.y
          const distance = Math.sqrt(dx * dx + dy * dy)

          if (distance < 3) {
            const force = (3 - distance) * 0.02
            particleData.velocity.x += (dx / distance) * force
            particleData.velocity.y += (dy / distance) * force
          }

          // Apply velocity
          positions[i3] += particleData.velocity.x
          positions[i3 + 1] += particleData.velocity.y
          positions[i3 + 2] = 0 // Keep in 2D plane

          // Collision with DOM elements
          const screenX = ((positions[i3] / 10 + 1) * window.innerWidth) / 2
          const screenY = ((-positions[i3 + 1] / 10 + 1) * window.innerHeight) / 2

          sectionElementsRef.current.forEach((rect) => {
            if (
              screenX > rect.left - 20 &&
              screenX < rect.right + 20 &&
              screenY > rect.top - 20 &&
              screenY < rect.bottom + 20
            ) {
              // Collision response
              if (screenY < rect.top) {
                particleData.velocity.y = Math.abs(particleData.velocity.y) * 0.6
                positions[i3 + 1] = ((rect.top / window.innerHeight) * 2 - 1) * -10 - 0.2
              } else if (screenY > rect.bottom) {
                particleData.velocity.y = -Math.abs(particleData.velocity.y) * 0.6
                positions[i3 + 1] = ((rect.bottom / window.innerHeight) * 2 - 1) * -10 + 0.2
              }

              if (screenX < rect.left) {
                particleData.velocity.x = Math.abs(particleData.velocity.x) * 0.6
              } else if (screenX > rect.right) {
                particleData.velocity.x = -Math.abs(particleData.velocity.x) * 0.6
              }
            }
          })

          // Floor collision
          if (positions[i3 + 1] < -10) {
            positions[i3 + 1] = -10
            particleData.velocity.y *= -0.6
            particleData.velocity.x *= 0.95
          }

          // Wall collisions
          if (Math.abs(positions[i3]) > 15) {
            particleData.velocity.x *= -0.6
            positions[i3] = positions[i3] > 0 ? 15 : -15
          }

          // Damping
          particleData.velocity.multiplyScalar(0.99)
        }
        break

      default:
        particlesRef.current.rotation.y = state.clock.elapsedTime * 0.05
        break
    }

    particlesRef.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={particleCount} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={particleCount} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        vertexColors
        transparent
        opacity={0.6}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export function ParticleBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0">
      <Canvas camera={{ position: [0, 0, 5], fov: 75 }} gl={{ alpha: true, antialias: true }}>
        <Particles />
      </Canvas>
    </div>
  )
}
