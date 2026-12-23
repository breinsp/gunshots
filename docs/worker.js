// Sounds are worked out here, so that the page stays quick.

import {finished, workOut} from "./engine/make.js";

onmessage = ({data: {id, want, piece, worked}}) => {
  try {
    const result = worked ? finished(want, worked) : workOut(want, piece);
    postMessage({id, result}, worked ? result.sides.map(side => side.buffer) : [result.buffer]);
  } catch (wrong) {
    postMessage({id, wrong: wrong.message});
  }
};
