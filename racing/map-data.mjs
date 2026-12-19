// In the browser the bundler substitutes the same verified catalog as JSON.
import {currentPack} from '../server/pack.mjs'
export default currentPack.catalog
