// new/PanoramaControls.tsx
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface PanoramaControlsProps {
    standingPosition: [number, number, number]; // metres, eye height included
    startYawDegrees?: number;
    autoRotateDegreesPerSecond?: number;
}

export function PanoramaControls({ standingPosition, startYawDegrees = 0, autoRotateDegreesPerSecond = 2.4 }: PanoramaControlsProps) {
    const { camera, gl } = useThree();
    const yawDegrees = useRef(startYawDegrees);
    const pitchDegrees = useRef(-5);
    const fieldOfView = useRef(75);
    const autoRotate = useRef(true);

    useEffect(() => {
        const perspective = camera as THREE.PerspectiveCamera;
        const saved = { position: perspective.position.clone(), quaternion: perspective.quaternion.clone(), fov: perspective.fov };
        const element = gl.domElement;
        const pointers = new Map<number, { x: number; y: number }>();
        let pinchDistance = 0;

        const distance = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
        const onDown = (e: PointerEvent) => {
            element.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            autoRotate.current = false;
            if (pointers.size === 2) pinchDistance = distance();
        };
        const onMove = (e: PointerEvent) => {
            const previous = pointers.get(e.pointerId);
            if (!previous) return;
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (pointers.size === 1) {
                const degreesPerPixel = fieldOfView.current / element.clientHeight;
                yawDegrees.current += (e.clientX - previous.x) * degreesPerPixel;
                pitchDegrees.current = Math.max(-85, Math.min(85, pitchDegrees.current + (e.clientY - previous.y) * degreesPerPixel));
            } else if (pointers.size === 2) {
                const now = distance();
                if (pinchDistance) fieldOfView.current = Math.max(35, Math.min(100, (fieldOfView.current * pinchDistance) / now));
                pinchDistance = now;
            }
        };
        const onUp = (e: PointerEvent) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchDistance = 0; };
        const onWheel = (e: WheelEvent) => {
            e.preventDefault();
            autoRotate.current = false;
            fieldOfView.current = Math.max(35, Math.min(100, fieldOfView.current * (1 + Math.sign(e.deltaY) * 0.06)));
        };

        element.addEventListener("pointerdown", onDown);
        element.addEventListener("pointermove", onMove);
        element.addEventListener("pointerup", onUp);
        element.addEventListener("pointercancel", onUp);
        element.addEventListener("wheel", onWheel, { passive: false });

        return () => {
            element.removeEventListener("pointerdown", onDown);
            element.removeEventListener("pointermove", onMove);
            element.removeEventListener("pointerup", onUp);
            element.removeEventListener("pointercancel", onUp);
            element.removeEventListener("wheel", onWheel);
            perspective.position.copy(saved.position);
            perspective.quaternion.copy(saved.quaternion);
            perspective.fov = saved.fov;
            perspective.updateProjectionMatrix();
        };
    }, [camera, gl]);

    useFrame((_, delta) => {
        if (autoRotate.current) yawDegrees.current += autoRotateDegreesPerSecond * delta;
        const yaw = THREE.MathUtils.degToRad(yawDegrees.current), pitch = THREE.MathUtils.degToRad(pitchDegrees.current);
        const perspective = camera as THREE.PerspectiveCamera;
        perspective.fov = fieldOfView.current;
        perspective.updateProjectionMatrix();
        perspective.position.set(...standingPosition);
        perspective.lookAt(
            standingPosition[0] + Math.sin(yaw) * Math.cos(pitch),
            standingPosition[1] + Math.sin(pitch),
            standingPosition[2] - Math.cos(yaw) * Math.cos(pitch),
        );
    });

    return null;
}