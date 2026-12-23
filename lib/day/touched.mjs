// THE DAY IS TO BE COUNTED AGAIN though its calendar is the same (core step 1009): the person's place or their way of counting a road changed. One mark for the
// server, taken by the element's own minute (`keep.mjs`). On `globalThis`: Next may load a module twice in one server.
const KEY = Symbol.for('fractera.day.touched')
export const dayTouched = () => { globalThis[KEY] = true }
export const isTouched = () => globalThis[KEY] === true
export const takeTouched = () => { globalThis[KEY] = false }
