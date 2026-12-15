// Use complete sentences from agent commentary only. No prompts,
// code blocks, arguments, arbitrary names, numbers or unfinished fragments.
const topics = new Set(
  `
  accessibility account action actions activities activity agent agents alignment animation
  animations api app backend badge branch browser browsers build button buttons cache caching
  callback card cards cart changes check checkout checks chrome code codes codex collection color
  colors command commands comments commit component configuration content contrast controls count
  coverage crash css cursor dashboard data database default dependencies deployment design desktop
  details dialog display docs documentation duration error errors event events fields file files
  filter filters firefox fix focus font footer form frontend git header height history icon image
  images input interface javascript keyboard label labels layout link links list listener loading
  login logs menu merge migration mobile modal navigation node notification office offline page
  pages panel patch payment performance photo picker pipeline playwright preview product progress
  project pull python query recovery regression rendering repository request requests response
  responsive results retry review route rows safari screen script scripts scroll search selection
  server settings shell sidebar site spacing state status styles suite tab table task tasks test
  tests text theme time timeline timeout timing title token tool toolbar tools tracking type
  typescript update updates url validation version view views website width window work workflow
`
    .trim()
    .split(/\s+/),
)
const words = new Set(
  `
  a about accept accepted accepting access across actual add added adding adjusted adjusting
  affected affects after again against agent's all allow allows already also always an and another
  any anything appear appearing appears applied apply applying approach are around as at attempt
  attempts automatic automatically available away back bad based be because been before behavior
  behind better between big block blocked blocking both bottom breaking breaks brief briefly bring
  brings broken building builds built bundle but by called can can't cancelling capture captured
  capturing case cases caught cause change changed changing checked checking classification
  classified clean cleaning clear click clicking client close closed closes closing common compare
  compared comparing complete completed confirm confirmed connect connected consecutive contains
  context continue correct corrected correctly could couldn't counts create created creating current
  currently day delete deleting describe description detail detect detects did didn't difference
  different disable disabled displayed distinguish distinguishes do document does doesn't done down
  drive driven duplicate during each earlier easier easy edge edits either empty enable enabled end
  ends enough ensure even every everything exact example existing exit expand expected explain
  explains extra fail failed failing fails fall fallback fell few final find finding finishes first
  fixed fixing flow focused follow following for force former found fresh from full function
  generate generated generic gets getting give gives going good group grouped groups had handle
  handles handling happen happened happening happens hard has have help here hidden hide hides high
  hit how i i'll i'm i've identify if ignored improve improved improving in inactive include
  includes including information initial inside inspect inspected inspecting instead interaction
  into investigate investigating is isn't issue issues it it's items its itself just keep keeping
  keeps known large last later latest leave leaves left let light like limit line lines live load
  loads local long longer look looks lose loses lost lower main make makes making match matches
  matching messages might minutes miss misses missing more most move moved moves moving much
  multiple must my narrow need needed needs never new newer next night no not note notes now of
  often old on once one only open opened opening opens or original other our out output over own
  pane part pass passed passing path placed plan planning point preserve prevent prevents previous
  privacy problem processed produce produces prompts push raise reach read reading reads ready real
  rebuild recent recognize recognized recorded recording records refresh refreshes related release
  reload remaining remove removed removing render rendered renders repeat repeated repeats replace
  replaced report reported reproduce reproduced require required requires rerun reset resolve
  resolved restart restarted restore restored result retries return returns reveal reviewed
  reviewing right root row run running runs safe same save saved saves scan scrolls second see seen
  select selected send sending sends sent sentence sentences separate separately set several share
  short should show showed showing shows side simplify simply since single skip small smaller so
  something sometimes sorted source specific start started starts stateful stays step steps still
  stop stopped store stored story summaries summary support supporting supports sure switch
  switching take takes tell tells tested testing than that the their them then there there's these
  they things this through ticket to together too top trace traced track tried trigger triggers try
  turn turning turns two under understand unexpected unless unrecognized until up updated updating
  use used useful uses using verified verifies verify verifying very visible visual wait waiting
  walk want was watch way we we'll we're we've well were what when where which while why wider will
  with within without won't working works would wrap wraps write writes writing written wrong wrote
  yet you your
`
    .trim()
    .split(/\s+/),
)
function eligible(sentence) {
  if (sentence.length < 22 || sentence.length > 155 || !/^[A-Z][a-zA-Z ,’'-]+[.!]$/.test(sentence))
    return false
  if (
    !/^(?:I|We|The|This|Both|All|After|When|A|An|On|It|That|There|With|For|Only|Tests|Checking|Testing|Fixed|Added|Updated|Found|Verified|Removed|Changed)\b/.test(
      sentence,
    )
  )
    return false
  const tokens = sentence.slice(0, -1).replaceAll('’', "'").replaceAll(',', '').split(/[ -]+/)
  if (
    tokens
      .slice(1)
      .some(
        (token) =>
          /[A-Z]/.test(token) &&
          !/^(?:I|I'(?:ll|ve|m)|API|CSS|Git|Codex|JavaScript|TypeScript|Python|Chrome|Safari|Firefox|Playwright)$/.test(
            token,
          ),
      )
  )
    return false
  const lower = tokens.map((token) => token.toLowerCase())
  return (
    lower.some((token) => topics.has(token)) &&
    lower.every((token) => topics.has(token) || words.has(token))
  )
}
export function progress(text) {
  if (typeof text !== 'string') return
  const prose = text.split(/```|~~~/, 1)[0]
  let fallback
  for (const line of prose.split('\n')) {
    if (!/^[A-Z]/.test(line)) continue
    for (const sentence of line.split(/(?<=[.!?])\s+/)) {
      if (!eligible(sentence)) continue
      if (/^(?:I|We|The|Tests|Fixed|Added|Updated|Found|Verified|Changed)\b/.test(sentence))
        return sentence
      fallback ??= sentence
    }
  }
  return fallback
}
