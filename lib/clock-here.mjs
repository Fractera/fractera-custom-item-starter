// The first import of a script that reads or writes an hour: from here on its process lives by the person's clock (lib/clock.mjs).
import { setClock } from './clock.mjs'
setClock()
