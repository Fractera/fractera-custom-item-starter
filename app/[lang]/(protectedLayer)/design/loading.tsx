import { TgScreenWait } from "@/components/tg/tg-screen-wait"

// 1013-4: every screen of the design studio opens as its own outline while the page is on its way (the menu and the frame stay).
// It stands at the root of the branch: only so the outline is known before the server answers. The price: a wrong address of this closed branch says
// «404» on the screen (and noindex) with the status 200 — nobody but the signed-in person comes here.
export default TgScreenWait
