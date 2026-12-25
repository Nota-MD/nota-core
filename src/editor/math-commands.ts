






























































import { PHYSICS_MACROS, PHYSICS_SAMPLES } from "./math-macros";







export type candidate = {
  command: string;

  description: string;

  insert: string;

  sample: string;

  normalUse: boolean;

  family: "command" | "physics";
};








type HandWrittenCommand = readonly [
  commandName: string,
  insert: string,
  sample: string,
  description: string,
];


const commonCommandNames = new Set([
  "frac",
  "sqrt",
  "sum",
  "int",
  "lim",
  "alpha",
  "theta",
  "left",
  "right",
  "text",
]);





const handWrittenCommands: readonly HandWrittenCommand[] = [

  ["frac", "\\frac{}{}", "\\frac{a}{b}", "fraction"],
  ["dfrac", "\\dfrac{}{}", "\\dfrac{a}{b}", "display fraction"],
  ["sqrt", "\\sqrt{}", "\\sqrt{x}", "square root"],
  ["sum", "\\sum_{}^{}", "\\sum_{i=1}^{n} a_i", "summation"],
  ["prod", "\\prod_{}^{}", "\\prod_{i=1}^{n} a_i", "product"],
  ["int", "\\int_{}^{}", "\\int_{a}^{b} f(x)\\,dx", "definite integral"],
  ["iint", "\\iint_{}^{}", "\\iint_{D} f\\,dA", "double integral"],
  ["oint", "\\oint", "\\oint_C f\\,dz", "contour integral"],
  ["lim", "\\lim_{}", "\\lim_{x \\to 0} \\frac{\\sin x}{x}", "limit"],
  ["binom", "\\binom{}{}", "\\binom{n}{k}", "binomial coefficient"],
  ["begin", "\\begin{}", "\\begin{matrix} a & b \\\\ c & d \\end{matrix}", "environment (matrix / cases / aligned...)"],
  ["left", "\\left(\\right)", "\\left( \\frac{a}{b} \\right)", "automatic parentheses"],





  ["right", "", "\\left. x \\right)", "closing automatic parenthesis"],
  ["text", "\\text{}", "\\text{where } x > 0", "text inside a formula"],
  ["operatorname", "\\operatorname{}", "\\operatorname{tr} A", "upright custom operator"],
  ["boldsymbol", "\\boldsymbol{}", "\\boldsymbol{\\theta}", "bold"],
  ["mathrm", "\\mathrm{}", "\\mathrm{d}", "upright"],



  ["alpha", "", "", "Greek letter α"],
  ["beta", "", "", "Greek letter β"],
  ["gamma", "", "", "Greek letter γ"],
  ["delta", "", "", "Greek letter δ"],
  ["epsilon", "", "", "Greek letter ϵ"],
  ["varepsilon", "", "", "Greek letter ε"],
  ["zeta", "", "", "Greek letter ζ"],
  ["eta", "", "", "Greek letter η"],
  ["theta", "", "", "Greek letter θ"],
  ["vartheta", "", "", "Greek letter ϑ"],
  ["iota", "", "", "Greek letter ι"],
  ["kappa", "", "", "Greek letter κ"],
  ["lambda", "", "", "Greek letter λ"],
  ["mu", "", "", "Greek letter μ"],
  ["nu", "", "", "Greek letter ν"],
  ["xi", "", "", "Greek letter ξ"],
  ["pi", "", "", "Greek letter π"],
  ["rho", "", "", "Greek letter ρ"],
  ["sigma", "", "", "Greek letter σ"],
  ["tau", "", "", "Greek letter τ"],
  ["phi", "", "", "Greek letter ϕ"],
  ["varphi", "", "", "Greek letter φ"],
  ["chi", "", "", "Greek letter χ"],
  ["psi", "", "", "Greek letter ψ"],
  ["omega", "", "", "Greek letter ω"],
  ["Gamma", "", "", "Greek capital Γ"],
  ["Delta", "", "", "Greek capital Δ"],
  ["Theta", "", "", "Greek capital Θ"],
  ["Lambda", "", "", "Greek capital Λ"],
  ["Pi", "", "", "Greek capital Π"],
  ["Sigma", "", "", "Greek capital Σ"],
  ["Phi", "", "", "Greek capital Φ"],
  ["Psi", "", "", "Greek capital Ψ"],
  ["Omega", "", "", "Greek capital Ω"],


  ["times", "", "", "multiplication ×"],
  ["div", "", "", "division ÷"],
  ["pm", "", "", "plus-minus ±"],
  ["mp", "", "", "minus-plus ∓"],
  ["cdot", "", "", "dot product ·"],
  ["ast", "", "", "asterisk ∗"],
  ["circ", "", "", "composition ∘"],
  ["oplus", "", "", "direct sum ⊕"],
  ["otimes", "", "", "tensor product ⊗"],
  ["partial", "", "", "partial derivative ∂"],
  ["nabla", "", "", "gradient ∇"],
  ["infty", "", "", "infinity ∞"],


  ["le", "", "", "less than or equal ≤"],
  ["ge", "", "", "greater than or equal ≥"],
  ["ne", "", "", "not equal ≠"],
  ["approx", "", "", "approximately equal ≈"],
  ["equiv", "", "", "identical ≡"],
  ["sim", "", "", "similar ∼"],
  ["propto", "", "", "proportional to ∝"],
  ["in", "", "", "element of ∈"],
  ["notin", "", "", "not element of ∉"],
  ["subset", "", "", "proper subset ⊂"],
  ["subseteq", "", "", "subset or equal ⊆"],
  ["cup", "", "", "union ∪"],
  ["cap", "", "", "intersection ∩"],
  ["forall", "", "", "for all ∀"],
  ["exists", "", "", "exists ∃"],


  ["to", "", "", "right arrow →"],
  ["rightarrow", "", "", "right arrow →"],
  ["leftarrow", "", "", "left arrow ←"],
  ["leftrightarrow", "", "", "bidirectional arrow ↔"],
  ["Rightarrow", "", "", "implies ⇒"],
  ["Leftarrow", "", "", "implied by ⇐"],
  ["Leftrightarrow", "", "", "equivalent ⇔"],
  ["mapsto", "", "", "maps to ↦"],


  ["cdots", "", "", "centered ellipsis ⋯"],
  ["ldots", "", "", "baseline ellipsis …"],
  ["vdots", "", "", "vertical ellipsis ⋮"],
  ["ddots", "", "", "diagonal ellipsis ⋱"],
  ["hat", "\\hat{}", "\\hat{x}", "one-character hat"],
  ["bar", "\\bar{}", "\\bar{x}", "one-character overline"],
  ["vec", "\\vec{}", "\\vec{a}", "vector arrow"],
  ["dot", "\\dot{}", "\\dot{x}", "first derivative dot"],
  ["ddot", "\\ddot{}", "\\ddot{x}", "second derivative dot"],
  ["tilde", "\\tilde{}", "\\tilde{x}", "tilde"],
  ["overline", "\\overline{}", "\\overline{AB}", "overline"],
  ["underline", "\\underline{}", "\\underline{AB}", "underline"],
  ["widehat", "\\widehat{}", "\\widehat{ABC}", "hat accent"],
  ["overrightarrow", "\\overrightarrow{}", "\\overrightarrow{AB}", "long arrow"],


  ["displaystyle", "", "", "use display formula sizing"],
  ["textstyle", "", "", "use inline formula sizing"],
  ["quad", "", "", "single wide space"],
  ["qquad", "", "", "double wide space"],
  ["limits", "", "\\sum\\limits_{i=1}^{n} a_i", "move limits above and below the operator"],
  ["nolimits", "", "\\sum\\nolimits_{i=1}^{n} a_i", "move limits beside the operator"],


  ["LaTeX", "", "\\LaTeX", "LaTeX wordmark"],
  ["TeX", "", "\\TeX", "TeX wordmark"],
  ["tfrac", "\\tfrac{}{}", "\\tfrac{a}{b}", "text-style fraction"],
  ["cfrac", "\\cfrac{}{}", "\\cfrac{1}{1+x}", "continued fraction"],
  ["dbinom", "\\dbinom{}{}", "\\dbinom{n}{k}", "display binomial coefficient"],
  ["tbinom", "\\tbinom{}{}", "\\tbinom{n}{k}", "text-style binomial coefficient"],
  ["mathbb", "\\mathbb{}", "\\mathbb{R}", "blackboard bold"],
  ["mathcal", "\\mathcal{}", "\\mathcal{F}", "calligraphic"],
  ["mathbf", "\\mathbf{}", "\\mathbf{x}", "bold math"],
  ["mathit", "\\mathit{}", "\\mathit{x}", "italic math"],
  ["mathsf", "\\mathsf{}", "\\mathsf{A}", "sans-serif math"],
  ["mathtt", "\\mathtt{}", "\\mathtt{x}", "monospace math"],
  ["mathfrak", "\\mathfrak{}", "\\mathfrak{g}", "Fraktur"],
  ["mathscr", "\\mathscr{}", "\\mathscr{L}", "script"],
  ["mathnormal", "\\mathnormal{}", "\\mathnormal{x}", "default math font"],
  ["boxed", "\\boxed{}", "\\boxed{x^2}", "boxed expression"],
  ["fbox", "\\fbox{}", "\\fbox{x}", "framed box"],
  ["overbrace", "\\overbrace{}", "\\overbrace{a+b}", "overbrace"],
  ["underbrace", "\\underbrace{}", "\\underbrace{a+b}", "underbrace"],
  ["overset", "\\overset{}{}", "\\overset{\\mathrm{def}}{=}", "put text above"],
  ["underset", "\\underset{}{}", "\\underset{n}{x}", "put text below"],
  ["stackrel", "\\stackrel{}{}", "\\stackrel{\\mathrm{def}}{=}", "stack relation"],
  ["substack", "\\substack{}", "\\sum_{\\substack{i=1\\\\j=2}} a_{ij}", "stacked subscript lines"],
  ["phantom", "\\phantom{}", "\\phantom{x}", "invisible placeholder"],
  ["hphantom", "\\hphantom{}", "\\hphantom{x}", "horizontal phantom"],
  ["vphantom", "\\vphantom{}", "\\vphantom{x}", "vertical phantom"],
  ["smash", "\\smash{}", "\\smash{x}", "remove height and depth"],
  ["textrm", "\\textrm{}", "\\textrm{text}", "roman text"],
  ["textbf", "\\textbf{}", "\\textbf{text}", "bold text"],
  ["textit", "\\textit{}", "\\textit{text}", "italic text"],
  ["textsf", "\\textsf{}", "\\textsf{text}", "sans-serif text"],
  ["texttt", "\\texttt{}", "\\texttt{text}", "monospace text"],
  ["mbox", "\\mbox{}", "\\mbox{text}", "horizontal text box"],
  ["emph", "\\emph{}", "\\emph{text}", "emphasized text"],
  ["mathop", "\\mathop{}", "\\mathop{\\mathrm{argmax}}", "custom operator"],
  ["breve", "\\breve{}", "\\breve{x}", "breve accent"],
  ["check", "\\check{}", "\\check{x}", "caron accent"],
  ["acute", "\\acute{}", "\\acute{x}", "acute accent"],
  ["grave", "\\grave{}", "\\grave{x}", "grave accent"],
  ["mathring", "\\mathring{}", "\\mathring{x}", "ring accent"],
  ["widetilde", "\\widetilde{}", "\\widetilde{ABC}", "wide tilde"],
  ["dddot", "\\dddot{}", "\\dddot{x}", "third derivative dot"],
  ["sin", "", "\\sin x", "sine"],
  ["cos", "", "\\cos x", "cosine"],
  ["tan", "", "\\tan x", "tangent"],
  ["cot", "", "\\cot x", "cotangent"],
  ["sec", "", "\\sec x", "secant"],
  ["csc", "", "\\csc x", "cosecant"],
  ["arcsin", "", "\\arcsin x", "arcsine"],
  ["arccos", "", "\\arccos x", "arccosine"],
  ["arctan", "", "\\arctan x", "arctangent"],
  ["sinh", "", "\\sinh x", "hyperbolic sine"],
  ["cosh", "", "\\cosh x", "hyperbolic cosine"],
  ["tanh", "", "\\tanh x", "hyperbolic tangent"],
  ["coth", "", "\\coth x", "hyperbolic cotangent"],
  ["log", "", "\\log x", "logarithm"],
  ["ln", "", "\\ln x", "natural logarithm"],
  ["lg", "", "\\lg x", "base-10 logarithm"],
  ["exp", "", "\\exp x", "exponential"],
  ["max", "", "\\max x", "maximum"],
  ["min", "", "\\min x", "minimum"],
  ["sup", "", "\\sup x", "supremum"],
  ["inf", "", "\\inf x", "infimum"],
  ["det", "", "\\det A", "determinant"],
  ["dim", "", "\\dim V", "dimension"],
  ["gcd", "", "\\gcd(a,b)", "greatest common divisor"],
  ["deg", "", "\\deg p", "degree"],
  ["ker", "", "\\ker T", "kernel"],
  ["hom", "", "\\hom(A,B)", "homomorphism space"],
  ["arg", "", "\\arg z", "argument"],
  ["Pr", "", "\\Pr(A)", "probability"],
  ["limsup", "", "\\limsup_{n\\to\\infty} a_n", "limit superior"],
  ["liminf", "", "\\liminf_{n\\to\\infty} a_n", "limit inferior"],
  ["bmod", "", "a \\bmod n", "binary modulo"],
  ["pmod", "\\pmod{}", "a \\pmod{n}", "parenthesized modulo"],
  ["leq", "", "a \\leq b", "less than or equal"],
  ["geq", "", "a \\geq b", "greater than or equal"],
  ["neq", "", "a \\neq b", "not equal"],
  ["lt", "", "a \\lt b", "less than"],
  ["gt", "", "a \\gt b", "greater than"],
  ["leqslant", "", "a \\leqslant b", "slanted less than or equal"],
  ["geqslant", "", "a \\geqslant b", "slanted greater than or equal"],
  ["ll", "", "a \\ll b", "much less than"],
  ["gg", "", "a \\gg b", "much greater than"],
  ["doteq", "", "a \\doteq b", "approximately equal with dot"],
  ["cong", "", "a \\cong b", "congruent"],
  ["simeq", "", "a \\simeq b", "asymptotically equal"],
  ["asymp", "", "a \\asymp b", "asymptotic relation"],
  ["parallel", "", "a \\parallel b", "parallel"],
  ["perp", "", "a \\perp b", "perpendicular"],
  ["mid", "", "a \\mid b", "divides"],
  ["nmid", "", "a \\nmid b", "does not divide"],
  ["vdash", "", "A \\vdash B", "turnstile"],
  ["dashv", "", "A \\dashv B", "reverse turnstile"],
  ["models", "", "A \\models B", "models"],
  ["vDash", "", "A \\vDash B", "semantic entailment"],
  ["implies", "", "A \\implies B", "implies"],
  ["impliedby", "", "A \\impliedby B", "implied by"],
  ["iff", "", "A \\iff B", "if and only if"],
  ["longrightarrow", "", "A \\longrightarrow B", "long right arrow"],
  ["longleftarrow", "", "A \\longleftarrow B", "long left arrow"],
  ["longleftrightarrow", "", "A \\longleftrightarrow B", "long bidirectional arrow"],
  ["Longrightarrow", "", "A \\Longrightarrow B", "long implies"],
  ["Longleftarrow", "", "A \\Longleftarrow B", "long implied by"],
  ["Longleftrightarrow", "", "A \\Longleftrightarrow B", "long equivalent"],
  ["uparrow", "", "x \\uparrow", "up arrow"],
  ["downarrow", "", "x \\downarrow", "down arrow"],
  ["updownarrow", "", "x \\updownarrow", "up-down arrow"],
  ["Uparrow", "", "x \\Uparrow", "double up arrow"],
  ["Downarrow", "", "x \\Downarrow", "double down arrow"],
  ["Updownarrow", "", "x \\Updownarrow", "double up-down arrow"],
  ["nearrow", "", "x \\nearrow", "north-east arrow"],
  ["searrow", "", "x \\searrow", "south-east arrow"],
  ["swarrow", "", "x \\swarrow", "south-west arrow"],
  ["nwarrow", "", "x \\nwarrow", "north-west arrow"],
  ["hookrightarrow", "", "A \\hookrightarrow B", "hooked right arrow"],
  ["hookleftarrow", "", "A \\hookleftarrow B", "hooked left arrow"],
  ["twoheadrightarrow", "", "A \\twoheadrightarrow B", "surjection arrow"],
  ["rightharpoonup", "", "A \\rightharpoonup B", "upper harpoon"],
  ["rightharpoondown", "", "A \\rightharpoondown B", "lower harpoon"],
  ["rightleftharpoons", "", "A \\rightleftharpoons B", "equilibrium arrows"],
  ["leftrightharpoons", "", "A \\leftrightharpoons B", "reverse equilibrium arrows"],
  ["emptyset", "", "\\emptyset", "empty set"],
  ["varnothing", "", "\\varnothing", "empty set"],
  ["aleph", "", "\\aleph", "aleph"],
  ["hbar", "", "\\hbar", "reduced Planck constant"],
  ["ell", "", "\\ell", "script l"],
  ["Re", "", "\\Re z", "real part"],
  ["Im", "", "\\Im z", "imaginary part"],
  ["wp", "", "\\wp", "Weierstrass p"],
  ["angle", "", "\\angle ABC", "angle"],
  ["triangle", "", "\\triangle ABC", "triangle"],
  ["square", "", "\\square", "square"],
  ["diamond", "", "\\diamond", "diamond"],
  ["star", "", "\\star", "star operator"],
  ["bullet", "", "\\bullet", "bullet"],
  ["ominus", "", "\\ominus", "circled minus"],
  ["oslash", "", "\\oslash", "circled slash"],
  ["odot", "", "\\odot", "circled dot"],
  ["bigcup", "", "\\bigcup_{i=1}^{n} A_i", "big union"],
  ["bigcap", "", "\\bigcap_{i=1}^{n} A_i", "big intersection"],
  ["bigoplus", "", "\\bigoplus_{i=1}^{n} V_i", "big direct sum"],
  ["bigotimes", "", "\\bigotimes_{i=1}^{n} V_i", "big tensor product"],
  ["bigvee", "", "\\bigvee_{i=1}^{n} P_i", "big disjunction"],
  ["bigwedge", "", "\\bigwedge_{i=1}^{n} P_i", "big conjunction"],
  ["coprod", "", "\\coprod_{i=1}^{n} A_i", "coproduct"],
  ["iiint", "\\iiint", "\\iiint_V f\\,dV", "triple integral"],
  ["therefore", "", "\\therefore", "therefore"],
  ["because", "", "\\because", "because"],
  ["neg", "", "\\neg P", "logical not"],
  ["lnot", "", "\\lnot P", "logical not"],
  ["land", "", "P \\land Q", "logical and"],
  ["lor", "", "P \\lor Q", "logical or"],
  ["wedge", "", "P \\wedge Q", "logical and"],
  ["vee", "", "P \\vee Q", "logical or"],
  ["top", "", "\\top", "top"],
  ["bot", "", "\\bot", "bottom"],
  ["nexists", "", "\\nexists x", "does not exist"],
  ["owns", "", "x \\owns y", "contains as member"],
  ["ni", "", "x \\ni y", "contains as member"],
  ["gets", "", "A \\gets B", "left arrow"],
  ["not", "", "\\not\\in", "negate relation"],
  ["enspace", "", "\\enspace", "en space"],
  ["thinspace", "", "\\thinspace", "thin space"],
  ["medspace", "", "\\medspace", "medium space"],
  ["thickspace", "", "\\thickspace", "thick space"],
  ["big", "", "\\big(", "big delimiter"],
  ["Big", "", "\\Big(", "Big delimiter"],
  ["bigg", "", "\\bigg(", "bigg delimiter"],
  ["Bigg", "", "\\Bigg(", "Bigg delimiter"],
  ["bigl", "", "\\bigl(x\\bigr)", "big left delimiter"],
  ["bigr", "", "\\bigl(x\\bigr)", "big right delimiter"],
  ["Bigl", "", "\\Bigl(x\\Bigr)", "Big left delimiter"],
  ["Bigr", "", "\\Bigl(x\\Bigr)", "Big right delimiter"],
  ["biggl", "", "\\biggl(x\\biggr)", "bigg left delimiter"],
  ["biggr", "", "\\biggl(x\\biggr)", "bigg right delimiter"],
  ["Biggl", "", "\\Biggl(x\\Biggr)", "Bigg left delimiter"],
  ["Biggr", "", "\\Biggl(x\\Biggr)", "Bigg right delimiter"],
  ["middle", "", "\\left(x\\middle|y\\right)", "middle delimiter"],
  ["langle", "", "\\langle x \\rangle", "left angle bracket"],
  ["rangle", "", "\\langle x \\rangle", "right angle bracket"],
  ["lfloor", "", "\\lfloor x \\rfloor", "left floor bracket"],
  ["rfloor", "", "\\lfloor x \\rfloor", "right floor bracket"],
  ["lceil", "", "\\lceil x \\rceil", "left ceiling bracket"],
  ["rceil", "", "\\lceil x \\rceil", "right ceiling bracket"],
  ["lbrace", "", "\\lbrace x \\rbrace", "left brace"],
  ["rbrace", "", "\\lbrace x \\rbrace", "right brace"],
  ["lbrack", "", "\\lbrack x \\rbrack", "left square bracket"],
  ["rbrack", "", "\\lbrack x \\rbrack", "right square bracket"],
  ["vert", "", "|x|", "vertical bar"],
  ["Vert", "", "\\|x\\|", "double vertical bar"],
  ["lvert", "", "\\lvert x \\rvert", "left vertical bar"],
  ["rvert", "", "\\lvert x \\rvert", "right vertical bar"],
  ["lVert", "", "\\lVert x \\rVert", "left double vertical bar"],
  ["rVert", "", "\\lVert x \\rVert", "right double vertical bar"],
  ["backslash", "", "\\backslash", "backslash symbol"],
  ["setminus", "", "A \\setminus B", "set difference"],
  ["smallsetminus", "", "A \\smallsetminus B", "small set difference"],
  ["colon", "", "f \\colon A \\to B", "colon punctuation"],
  ["dots", "", "\\dots", "ellipsis"],
  ["dotsc", "", "a, \\dotsc, b", "comma ellipsis"],
  ["dotsb", "", "a + \\dotsb + b", "binary ellipsis"],
  ["dotsm", "", "a \\dotsm b", "multiplication ellipsis"],
  ["dotsi", "", "\\int \\dotsi", "integral ellipsis"],
  ["iddots", "", "\\iddots", "reverse diagonal ellipsis"],
  ["sqcup", "", "A \\sqcup B", "square union"],
  ["sqcap", "", "A \\sqcap B", "square intersection"],
  ["uplus", "", "A \\uplus B", "multiset union"],
  ["amalg", "", "A \\amalg B", "amalgamation"],
  ["wr", "", "A \\wr B", "wreath product"],
  ["dagger", "", "\\dagger", "dagger"],
  ["ddagger", "", "\\ddagger", "double dagger"],
  ["triangleleft", "", "A \\triangleleft B", "triangle left"],
  ["triangleright", "", "A \\triangleright B", "triangle right"],
  ["bigtriangleup", "", "\\bigtriangleup", "big triangle up"],
  ["bigtriangledown", "", "\\bigtriangledown", "big triangle down"],
  ["lhd", "", "A \\lhd B", "left triangle relation"],
  ["rhd", "", "A \\rhd B", "right triangle relation"],
  ["unlhd", "", "A \\unlhd B", "left triangle with line"],
  ["unrhd", "", "A \\unrhd B", "right triangle with line"],
  ["prec", "", "A \\prec B", "precedes"],
  ["succ", "", "A \\succ B", "succeeds"],
  ["preceq", "", "A \\preceq B", "precedes or equal"],
  ["succeq", "", "A \\succeq B", "succeeds or equal"],
  ["preccurlyeq", "", "A \\preccurlyeq B", "curly precedes or equal"],
  ["succcurlyeq", "", "A \\succcurlyeq B", "curly succeeds or equal"],
  ["precsim", "", "A \\precsim B", "precedes or similar"],
  ["succsim", "", "A \\succsim B", "succeeds or similar"],
  ["subsetneq", "", "A \\subsetneq B", "proper subset not equal"],
  ["supset", "", "A \\supset B", "superset"],
  ["supsetneq", "", "A \\supsetneq B", "proper superset not equal"],
  ["sqsubset", "", "A \\sqsubset B", "square subset"],
  ["sqsupset", "", "A \\sqsupset B", "square superset"],
  ["sqsubseteq", "", "A \\sqsubseteq B", "square subset or equal"],
  ["sqsupseteq", "", "A \\sqsupseteq B", "square superset or equal"],
  ["bowtie", "", "A \\bowtie B", "bowtie relation"],
  ["smile", "", "A \\smile B", "smile relation"],
  ["frown", "", "A \\frown B", "frown relation"],
  ["triangleq", "", "A \\triangleq B", "defined as"],
  ["lesssim", "", "A \\lesssim B", "less or similar"],
  ["gtrsim", "", "A \\gtrsim B", "greater or similar"],
  ["lessapprox", "", "A \\lessapprox B", "less or approximately"],
  ["gtrapprox", "", "A \\gtrapprox B", "greater or approximately"],
  ["lneq", "", "A \\lneq B", "less but not equal"],
  ["gneq", "", "A \\gneq B", "greater but not equal"],
  ["lneqq", "", "A \\lneqq B", "strictly less not equal"],
  ["gneqq", "", "A \\gneqq B", "strictly greater not equal"],
  ["nsubseteq", "", "A \\nsubseteq B", "not subset or equal"],
  ["nsupseteq", "", "A \\nsupseteq B", "not superset or equal"],
  ["nprec", "", "A \\nprec B", "does not precede"],
  ["nsucc", "", "A \\nsucc B", "does not succeed"],
  ["nless", "", "A \\nless B", "not less"],
  ["ngtr", "", "A \\ngtr B", "not greater"],
  ["nleq", "", "A \\nleq B", "not less or equal"],
  ["ngeq", "", "A \\ngeq B", "not greater or equal"],
  ["lll", "", "A \\lll B", "much less than (triple)"],
  ["ggg", "", "A \\ggg B", "much greater than (triple)"],
  ["approxeq", "", "A \\approxeq B", "approximately equal"],
  ["backsim", "", "A \\backsim B", "reverse similar"],
  ["backsimeq", "", "A \\backsimeq B", "reverse similar or equal"],
  ["circeq", "", "A \\circeq B", "circle equal"],
  ["bumpeq", "", "A \\bumpeq B", "bump equal"],
  ["Bumpeq", "", "A \\Bumpeq B", "double bump equal"],
  ["doteqdot", "", "A \\doteqdot B", "dotted equalt"],
  ["fallingdotseq", "", "A \\fallingdotseq B", "falling dots equal"],
  ["risingdotseq", "", "A \\risingdotseq B", "rising dots equal"],
  ["eqcirc", "", "A \\eqcirc B", "circle equal"],
  ["leftrightarrows", "", "A \\leftrightarrows B", "left-right arrows"],
  ["rightleftarrows", "", "A \\rightleftarrows B", "right-left arrows"],
  ["leftleftarrows", "", "A \\leftleftarrows B", "double left arrows"],
  ["rightrightarrows", "", "A \\rightrightarrows B", "double right arrows"],
  ["upuparrows", "", "A \\upuparrows B", "double up arrows"],
  ["downdownarrows", "", "A \\downdownarrows B", "double down arrows"],
  ["leftarrowtail", "", "A \\leftarrowtail B", "left arrow with tail"],
  ["rightarrowtail", "", "A \\rightarrowtail B", "right arrow with tail"],
  ["looparrowleft", "", "A \\looparrowleft B", "looped left arrow"],
  ["looparrowright", "", "A \\looparrowright B", "looped right arrow"],
  ["circlearrowleft", "", "A \\circlearrowleft B", "circled left arrow"],
  ["circlearrowright", "", "A \\circlearrowright B", "circled right arrow"],
  ["curvearrowleft", "", "A \\curvearrowleft B", "curved left arrow"],
  ["curvearrowright", "", "A \\curvearrowright B", "curved right arrow"],
  ["dashleftarrow", "", "A \\dashleftarrow B", "dashed left arrow"],
  ["dashrightarrow", "", "A \\dashrightarrow B", "dashed right arrow"],
  ["multimap", "", "A \\multimap B", "multimap"],
  ["leftrightsquigarrow", "", "A \\leftrightsquigarrow B", "left-right squiggle arrow"],
  ["rightsquigarrow", "", "A \\rightsquigarrow B", "right squiggle arrow"],
  ["leadsto", "", "A \\leadsto B", "leads to"],
  ["Lsh", "", "A \\Lsh B", "left shift arrow"],
  ["Rsh", "", "A \\Rsh B", "right shift arrow"],
  ["nleftarrow", "", "A \\nleftarrow B", "negated left arrow"],
  ["nrightarrow", "", "A \\nrightarrow B", "negated right arrow"],
  ["nLeftarrow", "", "A \\nLeftarrow B", "negated double left arrow"],
  ["nRightarrow", "", "A \\nRightarrow B", "negated double right arrow"],
  ["nleftrightarrow", "", "A \\nleftrightarrow B", "negated bidirectional arrow"],
  ["nLeftrightarrow", "", "A \\nLeftrightarrow B", "negated double bidirectional arrow"],
  ["leftharpoonup", "", "A \\leftharpoonup B", "left upper harpoon"],
  ["leftharpoondown", "", "A \\leftharpoondown B", "left lower harpoon"],
  ["arccot", "", "\\arccot x", "arccotangent"],
  ["sech", "", "\\sech x", "hyperbolic secant"],
  ["csch", "", "\\csch x", "hyperbolic cosecant"],
  ["hspace", "\\hspace{}", "a \\hspace{1em} b", "horizontal space"],
  ["hfill", "", "a \\hfill b", "horizontal fill"],
  ["newline", "", "a \\newline b", "line break"],
  ["allowbreak", "", "\\allowbreak", "allow line break"],
  ["strut", "", "a\\strut b", "invisible strut"],
  ["mathstrut", "", "a\\mathstrut b", "math strut"],
  ["ddddot", "\\ddddot{}", "\\ddddot{x}", "fourth derivative dot"],
  ["widecheck", "\\widecheck{}", "\\widecheck{ABC}", "wide caron"],
  ["overleftarrow", "\\overleftarrow{}", "\\overleftarrow{AB}", "left arrow over"],
  ["overleftrightarrow", "\\overleftrightarrow{}", "\\overleftrightarrow{AB}", "double arrow over"],
  ["underleftarrow", "\\underleftarrow{}", "\\underleftarrow{AB}", "left arrow under"],
  ["underrightarrow", "\\underrightarrow{}", "\\underrightarrow{AB}", "right arrow under"],
  ["underleftrightarrow", "\\underleftrightarrow{}", "\\underleftrightarrow{AB}", "double arrow under"],
  ["checkmark", "", "\\checkmark", "check mark"],
  ["clubsuit", "", "\\clubsuit", "club suit"],
  ["diamondsuit", "", "\\diamondsuit", "diamond suit"],
  ["heartsuit", "", "\\heartsuit", "heart suit"],
  ["spadesuit", "", "\\spadesuit", "spade suit"],
  ["flat", "", "\\flat", "music flat"],
  ["natural", "", "\\natural", "music natural"],
  ["sharp", "", "\\sharp", "music sharp"],
  ["prime", "", "x'", "prime"],
  ["backprime", "", "\\backprime", "back prime"],
  ["measuredangle", "", "\\measuredangle", "measured angle"],
  ["sphericalangle", "", "\\sphericalangle", "spherical angle"],
  ["vartriangle", "", "\\vartriangle", "triangle"],
  ["triangledown", "", "\\triangledown", "triangle down"],
  ["lozenge", "", "\\lozenge", "lozenge"],
  ["blacktriangle", "", "\\blacktriangle", "filled triangle"],
  ["blacktriangleleft", "", "\\blacktriangleleft", "filled left triangle"],
  ["blacktriangleright", "", "\\blacktriangleright", "filled right triangle"],
  ["blacksquare", "", "\\blacksquare", "filled square"],
  ["blacklozenge", "", "\\blacklozenge", "filled lozenge"],
  ["circledast", "", "\\circledast", "circled asterisk"],
  ["circledcirc", "", "\\circledcirc", "circled circle"],
  ["circleddash", "", "\\circleddash", "circled dash"],
  ["boxplus", "", "A \\boxplus B", "boxed plus"],
  ["boxminus", "", "A \\boxminus B", "boxed minus"],
  ["boxtimes", "", "A \\boxtimes B", "boxed times"],
  ["boxdot", "", "A \\boxdot B", "boxed dot"],
  ["ltimes", "", "A \\ltimes B", "left semidirect product"],
  ["rtimes", "", "A \\rtimes B", "right semidirect product"],
  ["curlyvee", "", "A \\curlyvee B", "curly logical or"],
  ["curlywedge", "", "A \\curlywedge B", "curly logical and"],
  ["Cap", "", "A \\Cap B", "double intersection"],
  ["Cup", "", "A \\Cup B", "double union"],
  ["barwedge", "", "A \\barwedge B", "bar wedge"],
  ["veebar", "", "A \\veebar B", "vee bar"],
  ["doublebarwedge", "", "A \\doublebarwedge B", "double bar wedge"],
  ["intercal", "", "A \\intercal B", "intercal"],
  ["divideontimes", "", "A \\divideontimes B", "circled division"],
  ["dotplus", "", "A \\dotplus B", "dotted plus"],
  ["textnormal", "\\textnormal{}", "\\textnormal{text}", "normal text"],
  ["textup", "\\textup{}", "\\textup{text}", "upright text"],
  ["textsl", "\\textsl{}", "\\textsl{text}", "slanted text"],
  ["textsc", "\\textsc{}", "\\textsc{text}", "small caps text"],
];











export const candidateLimit = 20;









function handWrittenCandidate(item: HandWrittenCommand): candidate {
  const [commandName, insert, sample, description] = item;
  const command = `\\${commandName}`;
  const insertion = insert === "" ? command : insert;
  return {
    command,
    description,
    insert: insertion,
    sample: sample === "" ? insertion : sample,
    normalUse: commonCommandNames.has(commandName),
    family: "command",
  };
}







function numberParameter(expansion: string): number {
  let highest = 0;
  for (const match of expansion.matchAll(/#(\d)/g)) {
    const ordinal = Number(match[1]);
    if (ordinal > highest) highest = ordinal;
  }
  return highest;
}








function physicsCandidates(): candidate[] {
  const candidates: candidate[] = [];
  for (const [command, expansion] of Object.entries(PHYSICS_MACROS)) {
    const parameterCount = numberParameter(expansion);
    candidates.push({
      command,
      description: parameterCount
        ? `physics macro with ${parameterCount} argument(s)`
        : "physics macro without arguments",
      insert: command + "{}".repeat(parameterCount),
      sample: PHYSICS_SAMPLES[command as keyof typeof PHYSICS_SAMPLES] ?? command,
      normalUse: false,
      family: "physics",
    });
  }
  return candidates;
}







const physicsName = new Set(Object.keys(PHYSICS_MACROS));


















export function createCommandTable(hasPhysics: boolean): candidate[] {
  const handWritten = handWrittenCommands.map(handWrittenCandidate);
  const candidates = hasPhysics
    ? handWritten.filter((item) => !physicsName.has(item.command))
    : handWritten;
  if (hasPhysics) candidates.push(...physicsCandidates());
  return candidates;
}


export type WhenScene = {
  start: number;
  word: string;
};


const isAsciiLetter = (character: string): boolean => /^[A-Za-z]$/.test(character);












export function findCurrent(source: string, cursor: number): WhenScene | null {
  if (cursor <= 0 || cursor > source.length) return null;

  let i = cursor;



  while (i > 0 && isAsciiLetter(source.charAt(i - 1))) i--;
  if (i === 0) return null;
  if (source[i - 1] !== "\\") return null;


  let precedingSlashes = 0;
  while (
    i - 2 - precedingSlashes >= 0 &&
    source[i - 2 - precedingSlashes] === "\\"
  ) {
    precedingSlashes++;
  }
  if (precedingSlashes % 2 === 1) return null;

  return { start: i - 1, word: source.slice(i, cursor) };
}
















export function pickCandidate(
  commands: readonly candidate[],
  word: string,
  limit = candidateLimit,
): candidate[] {
  if (word === "") {
    return commands.filter((item) => item.normalUse).slice(0, limit);
  }

  const smallWord = word.toLowerCase();
  const middle = commands.filter((item) =>
    item.command.slice(1).toLowerCase().startsWith(smallWord),
  );
  return [...middle]
    .sort((alpha, beta) => alpha.command.length - beta.command.length || alpha.command.localeCompare(beta.command))
    .slice(0, limit);
}


export type ReceiveBelow = {
  source: string;
  cursor: number;
};











export function setUse(
  source: string,
  cursor: number,
  scene: WhenScene,
  item: candidate,
): ReceiveBelow {
  const nextSource =
    source.slice(0, scene.start) + item.insert + source.slice(cursor);
  const hole = item.insert.indexOf("{}");
  return {
    source: nextSource,
    cursor: scene.start + (hole >= 0 ? hole + 1 : item.insert.length),
  };
}
