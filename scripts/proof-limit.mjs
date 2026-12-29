// HOW LONG A TEST WAITS BEFORE IT CUTS A PROGRAM THAT HANGS (core step 1036-2). A limit is written for the machine the test was written on; a person's
// server may be many times slower, and a good commit must not fall there for that (✗ 28 December: 240 seconds given, 303 needed). The node times its
// machine once before it proves somebody's commit and gives the factor; where nobody gave one, the limit is what it says. `check:two-places` holds it.
const factor = Number(process.env.PROOF_FACTOR)
/** @param {number} ms the limit on the machine where the test was written */
export const limit = (ms) => Math.round(ms * (factor >= 1 && factor <= 10 ? factor : 1))
