import { Mini3DViewer } from './Mini3DViewer';

interface Assistant3DAvatarProps {
  size?: number;
}

export function Assistant3DAvatar({ size = 48 }: Assistant3DAvatarProps) {
  return (
    <Mini3DViewer
      modelPath="./models/cute-assistant.glb"
      size={size}
      camY={1.55}
      lookY={1.25}
      camZ={3.6}
    />
  );
}
