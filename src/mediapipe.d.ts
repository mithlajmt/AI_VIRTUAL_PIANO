declare module '@mediapipe/tasks-vision' {
  export interface NormalizedLandmark {
    x: number;
    y: number;
    z: number;
    visibility?: number;
  }

  export interface Category {
    score: number;
    index: number;
    categoryName: string;
    displayName: string;
  }

  export interface HandLandmarkerResult {
    landmarks: NormalizedLandmark[][];
    worldLandmarks: NormalizedLandmark[][];
    handednesses: Category[][];
  }

  export interface BoundingBox {
    originX: number;
    originY: number;
    width: number;
    height: number;
    angle?: number;
  }

  export interface Detection {
    boundingBox?: BoundingBox;
    categories: Category[];
  }

  export interface FaceDetectorResult {
    detections: Detection[];
  }

  export class FilesetResolver {
    static forVisionTasks(url: string): Promise<unknown>;
  }

  export class HandLandmarker {
    static createFromOptions(vision: unknown, options: Record<string, unknown>): Promise<HandLandmarker>;
    detectForVideo(video: HTMLVideoElement, timestamp: number): HandLandmarkerResult;
    close(): void;
  }

  export class FaceDetector {
    static createFromOptions(vision: unknown, options: Record<string, unknown>): Promise<FaceDetector>;
    detectForVideo(video: HTMLVideoElement, timestamp: number): FaceDetectorResult;
    close(): void;
  }
}
