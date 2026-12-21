import { Composition } from "remotion";
import { VeilPayPitch } from "./VeilPayPitch";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VeilPayPitch"
      component={VeilPayPitch}
      durationInFrames={2250}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
