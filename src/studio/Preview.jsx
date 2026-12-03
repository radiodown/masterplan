import { useEffect, useLayoutEffect, useRef } from 'react';
import { mountPreview } from './previewScene.js';

export default function Preview({ scene, mode, room, items, selected, height, fov, daylightBrightness, setUnavailable, setWalkStatus, walkReady, setWalkReady, onPickRoom }) {
  const viewport = useRef(null);
  useLayoutEffect(() => {
    setWalkReady(false);
    try {
      scene.current = mountPreview(viewport.current, setWalkStatus, setWalkReady, onPickRoom);
    } catch (error) {
      console.error('편집기의 3D 미리보기를 시작하지 못했습니다.', error);
      setUnavailable(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [scene, setUnavailable, setWalkStatus, setWalkReady, onPickRoom]);
  useEffect(() => {
    scene.current?.setFurniture(items, selected);
  }, [scene, items, selected]);
  useEffect(() => {
    scene.current?.setEye(height, fov);
  }, [scene, height, fov]);
  useEffect(() => {
    scene.current?.setDaylightBrightness(daylightBrightness);
  }, [scene, daylightBrightness]);
  useEffect(() => {
    scene.current?.setMode(mode, room);
  }, [scene, mode, room]);

  const preparing = mode === 'walk' && !walkReady;
  return <div ref={viewport} className="studio-preview" hidden={mode === 'plan'} tabIndex={0} aria-busy={preparing} inert={preparing}
    role="group" aria-label={mode === 'walk' ? '1인칭 시점' : '3D 가구 배치 모델'} aria-describedby="view-help" />;
}
