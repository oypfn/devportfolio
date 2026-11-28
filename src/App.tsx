import {ArrowDownRight,ArrowUpRight,Code2,Github} from 'lucide-react';

const projectRoot = 'https://github.com/oypfn/devportfolio/tree/main/projects';

const projects = [
  {
    n: '01',
    name: 'Turno Board',
    type: 'Scheduling web app',
    description: 'Plan team shifts, check overnight overlaps and export a filtered weekly schedule to CSV.',
    stack: 'JavaScript · HTML · CSS',
    href: projectRoot + '/turno-board',
  },
  {
    n: '02',
    name: 'Stockroom API',
    type: 'Inventory REST API',
    description: 'Track stock by SKU, find low-stock items and record movements without duplicating retries.',
    stack: 'Python · SQLite · OpenAPI',
    href: projectRoot + '/stockroom-api',
  },
  {
    n: '03',
    name: 'Ledger Check',
    type: 'Command-line tool',
    description: 'Reconcile transaction CSVs by reference, review amount differences and export results.',
    stack: 'Python · CSV · JSON',
    href: projectRoot + '/ledger-check',
  },
  {
    n: '04',
    name: 'Contrast Lab',
    type: 'Accessibility tool',
    description: 'Compare text and background colors, preview their contrast and copy the CSS.',
    stack: 'JavaScript · HTML · CSS',
    href: projectRoot + '/contrast-lab',
  },
  {
    n: '05',
    name: 'Ruta Mínima',
    type: 'Route planning CLI',
    description: 'Find the fastest route through a weighted network imported from CSV.',
    stack: 'Go · Dijkstra · CSV',
    href: projectRoot + '/ruta-minima',
  },
];

export default function App(){return <div className="page"><nav><a className="wordmark" href="#">RA<span>.</span></a><div><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a></div><a className="resume" href="#contact">Let's talk <ArrowUpRight size={14}/></a></nav><main><section className="hero"><div className="availability"><i/> OPEN TO JUNIOR DEVELOPER OPPORTUNITIES</div><p className="kicker">DEVELOPER PORTFOLIO · 2026</p><h1>Building useful<br/>things for the <em>web.</em></h1><p className="intro">I'm a web development student focused on clean interfaces, practical software and the details that make digital products reliable.</p><div className="hero-actions"><a className="primary" href="#work">Explore selected work <ArrowDownRight size={16}/></a><a className="textlink" href="#contact">Find me on GitHub <ArrowUpRight size={15}/></a></div><div className="hero-foot"><span>BASED IN BILBAO, SPAIN</span><span>HTML · CSS · JAVASCRIPT · REACT · JAVA · SQL</span></div></section><section id="work" className="work"><div className="section-label"><span>01 / SELECTED WORK</span><span>SOURCE CODE & GUIDES</span></div><div className="work-title"><h2>Selected projects<span>.</span></h2><p>Practical projects built to solve real problems and demonstrate thoughtful engineering.</p></div><div className="project-list">{projects.map(p=><article className="project" key={p.n}><span className="number">{p.n}</span><div className="project-info"><small>{p.type}</small><h3>{p.name}</h3><p>{p.description}</p><div className="stack">{p.stack}</div></div><div className="project-link"><span>Runs locally</span><a href={p.href} target="_blank" rel="noreferrer" aria-label={'Open '+p.name+' project files'}><ArrowUpRight size={20}/></a></div></article>)}</div></section><section id="about" className="about"><div className="section-label"><span>02 / ABOUT</span><span>HOW I WORK</span></div><div className="about-grid"><h2>Curiosity into<br/><em>craft.</em></h2><div><p>I enjoy turning ideas into clear, accessible and maintainable web experiences. My learning path combines frontend development with backend fundamentals and databases.</p><div className="skills">{['HTML5','CSS3','JavaScript','TypeScript','React','Java','PHP','SQL','Git & GitHub','Python basics'].map(x=><span key={x}>{x}</span>)}</div></div></div></section><section id="contact" className="contact"><div className="section-label"><span>03 / CONTACT</span><span>NEXT OPPORTUNITY</span></div><div className="contact-row"><div><p className="kicker">HAVE A ROLE OR PROJECT IN MIND?</p><h2>Let's build<br/><em>something good.</em></h2></div><a className="mail" href="https://github.com/oypfn" target="_blank" rel="noreferrer"><Github size={18}/> GitHub profile <ArrowUpRight size={16}/></a></div></section></main><footer><span>© 2026 · Developer portfolio</span><div><a href="https://github.com/oypfn" target="_blank" rel="noreferrer" aria-label="GitHub profile"><Github size={16}/></a></div><span>DESIGNED & BUILT WITH CARE <Code2 size={13}/></span></footer></div>}
