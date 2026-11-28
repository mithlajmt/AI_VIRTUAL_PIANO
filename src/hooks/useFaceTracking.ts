import { useRef, useState, useCallback, useEffect } from 'react';
import { FilesetResolver, FaceDetector, type FaceDetectorResult } from '@mediapipe/tasks-vision';

export const useFaceTracking = () => {
  const [isFaceModelLoaded, setIsFaceModelLoaded] = useState(false);
  const [faceError, setFaceError] = useState<string | null>(null);
  const faceDetectorRef = useRef<FaceDetector | null>(null);

  useEffect(() => {
    let isActive = true;

    const initModel = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks('/wasm');

        const faceDetector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
        });

        if (isActive) {
          faceDetectorRef.current = faceDetector;
          setIsFaceModelLoaded(true);
        }
      } catch (err: unknown) {
        if (isActive) {
          const message = err instanceof Error ? err.message : 'Error initializing FaceDetector';
          setFaceError(message);
        }
      }
    };

    void initModel();

    return () => {
      isActive = false;
      if (faceDetectorRef.current) {
        try {
          faceDetectorRef.current.close();
        } catch {
          // ignore cleanup error
        }
        faceDetectorRef.current = null;
      }
    };
  }, []);

  const detectFaces = useCallback((videoElement: HTMLVideoElement, timestamp: number): FaceDetectorResult | null => {
    if (!faceDetectorRef.current) return null;
    try {
      return faceDetectorRef.current.detectForVideo(videoElement, timestamp);
    } catch (e) {
      console.error('Error during face detection', e);
      return null;
    }
  }, []);

  return {
    isFaceModelLoaded,
    detectFaces,
    faceError,
  };
};
