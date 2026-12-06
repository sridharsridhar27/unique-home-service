import type { ComponentType } from "react";
import type { ModelProps } from "../parts";
import type { TechId } from "../config";
import AcRo from "./AcRo";
import Cctv from "./Cctv";
import Chimney from "./Chimney";
import Electrical from "./Electrical";
import Fridge from "./Fridge";
import GasStove from "./GasStove";
import Laptop from "./Laptop";
import Plumbing from "./Plumbing";
import Washer from "./Washer";

export const MODELS: Record<TechId, ComponentType<ModelProps>> = {
  electrical: Electrical,
  plumbing: Plumbing,
  acRo: AcRo,
  washingMachine: Washer,
  fridge: Fridge,
  gasStove: GasStove,
  chimney: Chimney,
  cctv: Cctv,
  laptop: Laptop,
};
