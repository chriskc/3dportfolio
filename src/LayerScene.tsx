import { MeshTransmissionMaterial, OrbitControls, Text } from "@react-three/drei"
import { Canvas } from "@react-three/fiber"
import { EffectComposer } from "@react-three/postprocessing"
import { button, folder, useControls } from "leva"
import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import "./App.css"
import { RisographEffect } from "./effects/RisographEffect"

interface Controls {
    bgColor: string
    devMode: boolean
    lockCamera: boolean

    layer0Z: number
    layer1Z: number
    layer2Z: number

    imageColor: string
    imageWidth: number
    imageHeight: number

    text: string
    fontSize: number
    textColor: string

    thickness: number
    roughness: number
    transmission: number
    ior: number
    chromaticAberration: number
    distortion: number
    distortionScale: number
    temporalDistortion: number
    frontColor: string
    frontOpacity: number
    frontWidth: number
    frontHeight: number

    enableEffect: boolean
    grainIntensity: number
    grainScale: number
}

const downloadSettings = (settings: Controls) => {
    const dataStr = JSON.stringify(settings, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)
    const name = `layerscene-settings-${new Date().toISOString().split("T")[0]}.json`
    const link = document.createElement("a")
    link.setAttribute("href", dataUri)
    link.setAttribute("download", name)
    link.click()
}

const uploadSettings = (onLoad: (settings: Partial<Controls>) => void) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (ev) => {
            try {
                const settings = JSON.parse(ev.target?.result as string)
                onLoad(settings)
            } catch (err) {
                console.error("Error loading settings:", err)
                alert("Error loading settings file. Please check the file format.")
            }
        }
        reader.readAsText(file)
    }
    input.click()
}

function useWindowSize() {
    const [d, setD] = useState({ width: window.innerWidth, height: window.innerHeight })
    useEffect(() => {
        const onResize = () => setD({ width: window.innerWidth, height: window.innerHeight })
        window.addEventListener("resize", onResize)
        return () => window.removeEventListener("resize", onResize)
    }, [])
    return d
}

function ImageLayer({ controls }: { controls: Controls }) {
    return (
        <mesh position={[0, 0, -controls.layer0Z]}>
            <planeGeometry args={[controls.imageWidth, controls.imageHeight]} />
            <meshBasicMaterial color={controls.imageColor} side={THREE.DoubleSide} />
        </mesh>
    )
}

function TextLayer({ controls }: { controls: Controls }) {
    return (
        <group position={[0, 0, -controls.layer1Z]}>
            <Text
                font="https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/InstrumentSerif-Regular.ttf"
                fontSize={controls.fontSize}
                color={controls.textColor}
                anchorX="center"
                anchorY="middle"
                textAlign="center">
                {controls.text}
            </Text>
        </group>
    )
}

function ShaderLayer({ controls }: { controls: Controls }) {
    return (
        <mesh position={[0, 0, -controls.layer2Z]}>
            <planeGeometry args={[controls.frontWidth, controls.frontHeight]} />
            <MeshTransmissionMaterial
                thickness={controls.thickness}
                roughness={controls.roughness}
                transmission={controls.transmission}
                ior={controls.ior}
                chromaticAberration={controls.chromaticAberration}
                distortion={controls.distortion}
                distortionScale={controls.distortionScale}
                temporalDistortion={controls.temporalDistortion}
                color={controls.frontColor}
                transparent
                opacity={controls.frontOpacity}
                side={THREE.DoubleSide}
            />
        </mesh>
    )
}

function Scene({ controls }: { controls: Controls }) {
    const { devMode, lockCamera } = controls
    return (
        <>
            <ambientLight intensity={0.6} />
            <directionalLight position={[5, 5, 5]} intensity={1} />
            <pointLight position={[0, 0, 3]} intensity={0.5} />

            <ImageLayer controls={controls} />
            <TextLayer controls={controls} />
            <ShaderLayer controls={controls} />

            <OrbitControls
                enablePan={devMode}
                enableZoom={devMode}
                enableRotate={devMode}
                enableDamping
                enabled={!lockCamera}
                target={[0, 0, -controls.layer1Z]}
            />
        </>
    )
}

export default function LayerScene() {
    const [, setControlValues] = useState<Partial<Controls>>({})

    const controls = useControls({
        "Dev Mode": folder(
            {
                devMode: { value: false, label: "Enable Dev Mode" },
                lockCamera: { value: false, label: "Lock Camera" },
            },
            { collapsed: false }
        ),

        Background: folder(
            {
                bgColor: { value: "#2a2a2a", label: "Color" },
            },
            { collapsed: true }
        ),

        "Layer Distances": folder(
            {
                layer0Z: { value: 6, min: 0.5, max: 20, step: 0.1, label: "Back (Image) Z" },
                layer1Z: { value: 3, min: 0.5, max: 20, step: 0.1, label: "Mid (Text) Z" },
                layer2Z: { value: 1, min: 0.1, max: 20, step: 0.1, label: "Front (Shader) Z" },
            },
            { collapsed: false }
        ),

        "Front Layer (Shader)": folder(
            {
                thickness: { value: 0.5, min: 0, max: 10, step: 0.01 },
                roughness: { value: 0.15, min: 0, max: 1, step: 0.01 },
                transmission: { value: 1, min: 0, max: 1, step: 0.01 },
                ior: { value: 1.5, min: 1, max: 2.33, step: 0.01 },
                chromaticAberration: { value: 0.05, min: 0, max: 1, step: 0.01 },
                distortion: { value: 0.3, min: 0, max: 1, step: 0.01 },
                distortionScale: { value: 0.5, min: 0, max: 1, step: 0.01 },
                temporalDistortion: { value: 0.1, min: 0, max: 1, step: 0.01 },
                frontColor: { value: "#cccccc", label: "Color" },
                frontOpacity: { value: 1, min: 0, max: 1, step: 0.01, label: "Opacity" },
                frontWidth: { value: 8, min: 1, max: 20, step: 0.1, label: "Width" },
                frontHeight: { value: 5, min: 1, max: 20, step: 0.1, label: "Height" },
            },
            { collapsed: false }
        ),

        "Text Layer": folder(
            {
                text: { value: "FLOATING LAYERS", label: "Text" },
                fontSize: { value: 0.8, min: 0.1, max: 3, step: 0.05, label: "Size" },
                textColor: { value: "#e8e8e8", label: "Color" },
            },
            { collapsed: true }
        ),

        "Image Layer": folder(
            {
                imageColor: { value: "#888888", label: "Color" },
                imageWidth: { value: 40, min: 1, max: 100, step: 0.5, label: "Width" },
                imageHeight: { value: 25, min: 1, max: 100, step: 0.5, label: "Height" },
            },
            { collapsed: true }
        ),

        "Grain Effect": folder(
            {
                enableEffect: { value: false, label: "Enable Effect" },
                grainIntensity: {
                    value: 0.15,
                    min: 0,
                    max: 0.5,
                    step: 0.01,
                    label: "Grain Intensity",
                },
                grainScale: { value: 300, min: 50, max: 1000, step: 10, label: "Grain Scale" },
            },
            { collapsed: true }
        ),

        Settings: folder(
            {
                "Download Settings": button(() => downloadSettings(controls)),
                "Upload Settings": button(() =>
                    uploadSettings((s) => {
                        setControlValues(s)
                        window.location.reload()
                    })
                ),
            },
            { collapsed: true }
        ),
    }) as unknown as Controls

    const { width, height } = useWindowSize()
    const cameraRef = useRef<THREE.PerspectiveCamera>(null)

    useEffect(() => {
        if (!cameraRef.current) return
        cameraRef.current.aspect = width / height
        cameraRef.current.updateProjectionMatrix()
    }, [width, height])

    const cameraConfig = {
        position: controls.devMode
            ? ([4, 2, 6] as [number, number, number])
            : ([0, 0, 5] as [number, number, number]),
        fov: 45,
        aspect: width / height,
        near: 0.1,
        far: 1000,
        up: [0, 1, 0] as [number, number, number],
    }

    return (
        <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
            <Canvas
                gl={{ antialias: true }}
                style={{
                    width: "100%",
                    height: "100%",
                    display: "block",
                    backgroundColor: controls.bgColor,
                }}
                camera={cameraConfig}
                onCreated={({ camera }) => {
                    cameraRef.current = camera as THREE.PerspectiveCamera
                }}>
                <Scene controls={controls} />
                {controls.enableEffect && (
                    <EffectComposer>
                        <RisographEffect
                            grainIntensity={controls.grainIntensity}
                            grainScale={controls.grainScale}
                        />
                    </EffectComposer>
                )}
            </Canvas>
        </div>
    )
}
