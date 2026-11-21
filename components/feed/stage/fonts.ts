import { Archivo, Bricolage_Grotesque, Fraunces, Marcellus, Ma_Shan_Zheng, Noto_Serif_SC, ZCOOL_XiaoWei } from 'next/font/google'

const floor = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz', 'wdth'], display: 'swap', variable: '--font-nd-floor' })
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--font-nd-archivo' })
const marcellus = Marcellus({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-nd-marcellus' })
const fraunces = Fraunces({ subsets: ['latin'], axes: ['opsz'], style: ['normal', 'italic'], display: 'swap', variable: '--font-nd-fraunces' })
const han = Noto_Serif_SC({ preload: false, display: 'swap', variable: '--font-nd-han' })
const xiaowei = ZCOOL_XiaoWei({ weight: '400', preload: false, display: 'swap', variable: '--font-nd-xiaowei' })
const brush = Ma_Shan_Zheng({ weight: '400', preload: false, display: 'swap', variable: '--font-nd-brush' })

export const spikeFonts = [floor.variable, archivo.variable, marcellus.variable, fraunces.variable, han.variable, xiaowei.variable, brush.variable].join(' ')
export const brushFamily = brush.style.fontFamily
