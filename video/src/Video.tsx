import React from "react";
import {
  AbsoluteFill,
  Composition,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const C = {
  paper: "#FAF9F6",
  stone: "#F3F1EC",
  ink: "#1C1917",
  muted: "#716B63",
  line: "#DEDAD1",
  green: "#537568",
  greenSoft: "#E5ECE7",
  navy: "#203B49",
  gold: "#B18A58",
  white: "#FFFEFC",
};

const font = 'Arial, Helvetica, sans-serif';
const serif = 'Georgia, "Times New Roman", serif';

const fadeUp = (frame: number, start: number, duration = 22) => ({
  opacity: interpolate(frame, [start, start + duration], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"}),
  transform: `translateY(${interpolate(frame, [start, start + duration], [34, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})}px)`,
});

const Label: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{fontFamily: font, fontSize: 13, letterSpacing: 3, textTransform: "uppercase", color: C.green, fontWeight: 700}}>{children}</div>
);

const Frame: React.FC<{children: React.ReactNode; index: string; title: string}> = ({children, index, title}) => (
  <AbsoluteFill style={{backgroundColor: C.paper, color: C.ink, fontFamily: font, overflow: "hidden"}}>
    <div style={{position: "absolute", top: 42, left: 76, right: 76, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, letterSpacing: 1.2, color: C.muted}}>
      <span style={{fontWeight: 700, color: C.ink}}>SAT ACADEMY <span style={{color: C.green}}> / </span> DIGITAL EXPERIENCE</span>
      <span>{index} — {title.toUpperCase()}</span>
    </div>
    <div style={{position: "absolute", bottom: 38, left: 76, right: 76, height: 1, background: C.line}} />
    <div style={{position: "absolute", bottom: 17, left: 76, fontSize: 11, letterSpacing: 1.6, color: C.muted}}>A BETTER WAY TO LEARN</div>
    <div style={{position: "absolute", bottom: 17, right: 76, fontSize: 11, color: C.muted}}>NORTHSTAR / ACADEMY PLATFORM</div>
    {children}
  </AbsoluteFill>
);

const Browser: React.FC<{children: React.ReactNode; width?: number; height?: number}> = ({children, width = 900, height = 540}) => (
  <div style={{width, height, background: C.white, border: `1px solid ${C.line}`, borderRadius: 18, overflow: "hidden", boxShadow: "0 28px 70px rgba(45,38,28,.10)"}}>
    <div style={{height: 42, background: "#F0EEE8", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", padding: "0 16px", gap: 7}}>
      {["#D9A49A", "#D9C49A", "#A9BBAE"].map((color) => <span key={color} style={{width: 8, height: 8, borderRadius: 8, background: color}} />)}
      <div style={{marginLeft: 16, width: 250, height: 19, borderRadius: 5, background: "#E6E3DC"}} />
      <span style={{marginLeft: "auto", fontSize: 10, color: C.muted, letterSpacing: 1}}>ACADEMY WORKSPACE</span>
    </div>
    {children}
  </div>
);

const Stat: React.FC<{value: string; label: string}> = ({value, label}) => (
  <div style={{background: C.white, border: `1px solid ${C.line}`, borderRadius: 10, padding: "15px 17px"}}>
    <div style={{fontFamily: serif, fontSize: 29, color: C.navy}}>{value}</div>
    <div style={{fontSize: 10, color: C.muted, marginTop: 4}}>{label}</div>
  </div>
);

const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 18, stiffness: 90}});
  const words = ["A smarter", "way to run", "your academy."];
  return <Frame index="01" title="The introduction">
    <div style={{position: "absolute", left: 112, top: 205, width: 760}}>
      <div style={fadeUp(f, 8)}><Label>MEET YOUR NEW DIGITAL HOME</Label></div>
      <div style={{marginTop: 25, fontFamily: serif, fontSize: 100, lineHeight: .98, letterSpacing: -5}}>
        {words.map((word, i) => <div key={word} style={{...fadeUp(f, 20 + i * 11), color: i === 2 ? C.green : C.ink}}>{word}</div>)}
      </div>
      <div style={{...fadeUp(f, 65), marginTop: 28, fontSize: 20, color: C.muted, maxWidth: 550, lineHeight: 1.6}}>
        One connected experience for students, teachers, and the people who lead them.
      </div>
    </div>
    <div style={{position: "absolute", right: 135, bottom: 140, width: 190, height: 190, border: `1px solid ${C.line}`, borderRadius: "50%", transform: `scale(${0.7 + s * .3}) rotate(${f * .15}deg)`, opacity: .8}}>
      <div style={{position: "absolute", inset: 22, border: `1px solid ${C.green}`, borderRadius: "50%"}} />
      <div style={{position: "absolute", inset: 48, border: `1px solid ${C.line}`, borderRadius: "50%"}} />
      <div style={{position: "absolute", width: 9, height: 9, background: C.gold, borderRadius: "50%", top: 22, right: 35}} />
    </div>
  </Frame>;
};

const Student: React.FC = () => {
  const f = useCurrentFrame();
  return <Frame index="02" title="The student experience">
    <div style={{position: "absolute", left: 90, top: 125, width: 430}}>
      <div style={fadeUp(f, 5)}><Label>BUILT AROUND THE STUDENT</Label></div>
      <div style={{...fadeUp(f, 16), fontFamily: serif, fontSize: 58, lineHeight: 1.04, letterSpacing: -2, marginTop: 18}}>Practice with<br/><i style={{color: C.green}}>a clear purpose.</i></div>
      <p style={{...fadeUp(f, 34), fontSize: 18, color: C.muted, lineHeight: 1.6, maxWidth: 390, marginTop: 22}}>Personal practice, realistic mock exams, and feedback that helps every student know what to do next.</p>
      <div style={{...fadeUp(f, 52), display: "flex", gap: 10, marginTop: 26}}>
        <Stat value="680" label="PRACTICE SCORE"/>
        <Stat value="12" label="SKILLS IMPROVED"/>
      </div>
    </div>
    <div style={{position: "absolute", right: 50, top: 142, transform: `translateX(${interpolate(f, [0, 35], [80, 0], {extrapolateRight: "clamp"})}px)`, opacity: interpolate(f, [0, 24], [0, 1], {extrapolateRight: "clamp"})}}>
      <Browser width={700} height={510}>
        <div style={{display: "grid", gridTemplateColumns: "150px 1fr", height: 468}}>
          <div style={{background: "#F5F3EE", padding: 19, borderRight: `1px solid ${C.line}`}}>
            <div style={{fontFamily: serif, fontSize: 20, marginBottom: 28}}>My learning</div>
            {["Overview", "Practice", "Mock exams", "My progress"].map((t, i) => <div key={t} style={{padding: "11px 9px", marginBottom: 5, borderRadius: 6, fontSize: 11, color: i === 1 ? C.navy : C.muted, background: i === 1 ? C.greenSoft : "transparent", fontWeight: i === 1 ? 700 : 400}}>{t}</div>)}
          </div>
          <div style={{padding: 24}}>
            <div style={{fontFamily: serif, fontSize: 25}}>Good morning, Alex.</div>
            <div style={{fontSize: 10, color: C.muted, marginTop: 4}}>Your next step is ready when you are.</div>
            <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 19}}>
              <Stat value="84%" label="WEEKLY ACCURACY"/>
              <Stat value="06:42" label="STUDY STREAK"/>
            </div>
            <div style={{marginTop: 19, padding: 16, border: `1px solid ${C.line}`, borderRadius: 9}}>
              <div style={{fontSize: 11, fontWeight: 700}}>Continue practicing</div>
              <div style={{fontSize: 10, color: C.muted, marginTop: 4}}>Reading & Writing · Craft and Structure</div>
              <div style={{height: 5, background: "#ECE9E2", borderRadius: 4, marginTop: 13}}><div style={{width: "68%", height: 5, background: C.green, borderRadius: 4}} /></div>
              <div style={{fontSize: 9, color: C.muted, marginTop: 6}}>68% COMPLETE</div>
            </div>
            <div style={{display: "flex", gap: 9, marginTop: 13}}>
              {["Reading & Writing", "Math"].map((t) => <div key={t} style={{flex: 1, padding: 13, borderRadius: 8, background: C.stone, fontSize: 10}}>{t}<div style={{fontFamily: serif, fontSize: 18, marginTop: 8}}>Explore →</div></div>)}
            </div>
          </div>
        </div>
      </Browser>
    </div>
  </Frame>;
};

const Teacher: React.FC = () => {
  const f = useCurrentFrame();
  return <Frame index="03" title="The teacher experience">
    <div style={{position: "absolute", left: 92, top: 140, width: 390}}>
      <div style={fadeUp(f, 6)}><Label>MORE TIME FOR TEACHING</Label></div>
      <div style={{...fadeUp(f, 18), fontFamily: serif, fontSize: 60, lineHeight: 1.02, marginTop: 18}}>Everything a<br/>teacher needs.</div>
      <p style={{...fadeUp(f, 35), fontSize: 18, color: C.muted, lineHeight: 1.6, marginTop: 22}}>Create original questions, organize assignments, and understand how your students are progressing.</p>
      <div style={{...fadeUp(f, 53), marginTop: 24, display: "grid", gap: 12}}>
        {["Build question sets", "Assign focused practice", "Review class performance"].map((t, i) => <div key={t} style={{display: "flex", alignItems: "center", gap: 12, fontSize: 15}}><span style={{width: 23, height: 23, display: "grid", placeItems: "center", borderRadius: "50%", background: C.greenSoft, color: C.green}}>✓</span>{t}</div>)}
      </div>
    </div>
    <div style={{position: "absolute", right: 58, top: 150, transform: `translateY(${interpolate(f, [0, 30], [70, 0], {extrapolateRight: "clamp"})}px)`, opacity: interpolate(f, [0, 24], [0, 1], {extrapolateRight: "clamp"})}}>
      <Browser width={730} height={500}>
        <div style={{padding: 24}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
            <div><div style={{fontFamily: serif, fontSize: 25}}>Teacher workspace</div><div style={{fontSize: 10, color: C.muted, marginTop: 4}}>Your classes, at a glance</div></div>
            <div style={{background: C.navy, color: "white", borderRadius: 6, padding: "10px 15px", fontSize: 10}}>+ Create question set</div>
          </div>
          <div style={{display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 22}}>
            <Stat value="128" label="ACTIVE STUDENTS"/><Stat value="24" label="ASSIGNMENTS"/><Stat value="91%" label="CLASS COMPLETION"/>
          </div>
          <div style={{marginTop: 20, border: `1px solid ${C.line}`, borderRadius: 9, padding: 17}}>
            <div style={{fontSize: 11, fontWeight: 700, marginBottom: 13}}>Recent assignments</div>
            {["Algebra foundations", "Reading: evidence & ideas", "Advanced Math review"].map((t, i) => <div key={t} style={{display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `1px solid ${C.line}`, fontSize: 11}}><span>{t}</span><span style={{color: C.green}}>{[ "32 / 36 submitted", "28 / 30 submitted", "19 / 24 submitted"][i]}</span></div>)}
          </div>
        </div>
      </Browser>
    </div>
  </Frame>;
};

const AI: React.FC = () => {
  const f = useCurrentFrame();
  const cursor = interpolate(f, [20, 55], [0, 100], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return <Frame index="04" title="Intelligence built in">
    <div style={{position: "absolute", left: 110, top: 155, width: 470}}>
      <div style={fadeUp(f, 5)}><Label>YOUR ACADEMY, WITH AI</Label></div>
      <div style={{...fadeUp(f, 17), fontFamily: serif, fontSize: 64, lineHeight: 1.02, marginTop: 18}}>A little help.<br/><i style={{color: C.green}}>A lot smarter.</i></div>
      <p style={{...fadeUp(f, 34), fontSize: 18, color: C.muted, lineHeight: 1.6, marginTop: 22}}>AI tools support teachers and students with practice, explanations, and more personal learning paths.</p>
      <div style={{...fadeUp(f, 54), marginTop: 26, display: "flex", flexWrap: "wrap", gap: 8}}>
        {["Question generation", "Step-by-step explanations", "Study plans", "Writing feedback"].map((t) => <span key={t} style={{fontSize: 11, border: `1px solid ${C.line}`, borderRadius: 30, padding: "9px 13px", color: C.navy}}>{t}</span>)}
      </div>
    </div>
    <div style={{position: "absolute", right: 100, top: 180, width: 610, background: C.white, border: `1px solid ${C.line}`, borderRadius: 16, padding: 25, boxShadow: "0 28px 70px rgba(45,38,28,.09)", ...fadeUp(f, 15)}}>
      <div style={{display: "flex", alignItems: "center", gap: 10, borderBottom: `1px solid ${C.line}`, paddingBottom: 18}}>
        <div style={{width: 34, height: 34, display: "grid", placeItems: "center", borderRadius: 9, background: C.greenSoft, color: C.green, fontWeight: 700}}>✳</div>
        <div><div style={{fontSize: 13, fontWeight: 700}}>Academy AI assistant</div><div style={{fontSize: 10, color: C.muted}}>Ready to help you learn</div></div>
      </div>
      <div style={{marginTop: 22, background: C.stone, borderRadius: 10, padding: 16, fontSize: 12, lineHeight: 1.6, maxWidth: "88%"}}>Create an original SAT-style algebra question about linear equations.</div>
      <div style={{marginTop: 16, fontSize: 11, color: C.green, fontWeight: 700}}>GENERATING A PRACTICE QUESTION</div>
      <div style={{marginTop: 12, height: 3, background: "#ECE9E2", borderRadius: 3}}><div style={{height: 3, width: `${cursor}%`, background: C.green, borderRadius: 3}} /></div>
      <div style={{marginTop: 19, border: `1px solid ${C.line}`, borderRadius: 9, padding: 16, opacity: interpolate(f, [48, 65], [0, 1], {extrapolateRight: "clamp"})}}>
        <div style={{fontSize: 10, color: C.muted, letterSpacing: 1}}>SAMPLE ORIGINAL QUESTION</div>
        <div style={{fontFamily: serif, fontSize: 19, marginTop: 9}}>If 3x + 7 = 25, what is the value of x?</div>
        <div style={{display: "flex", gap: 9, marginTop: 15}}>{["A · 4", "B · 6", "C · 8", "D · 10"].map((v, i) => <div key={v} style={{flex: 1, padding: 10, background: i === 1 ? C.greenSoft : C.stone, borderRadius: 6, fontSize: 11, color: i === 1 ? C.green : C.ink, textAlign: "center"}}>{v}</div>)}</div>
      </div>
    </div>
  </Frame>;
};

const Admin: React.FC = () => {
  const f = useCurrentFrame();
  return <Frame index="05" title="One connected academy">
    <div style={{position: "absolute", left: 100, top: 160, width: 420}}>
      <div style={fadeUp(f, 5)}><Label>CLARITY FOR THE PEOPLE IN CHARGE</Label></div>
      <div style={{...fadeUp(f, 17), fontFamily: serif, fontSize: 62, lineHeight: 1.03, marginTop: 18}}>The whole<br/>picture. <i style={{color: C.green}}>One place.</i></div>
      <p style={{...fadeUp(f, 35), fontSize: 18, color: C.muted, lineHeight: 1.6, marginTop: 22}}>Manage your academy with connected tools for people, learning, payments, and performance.</p>
    </div>
    <div style={{position: "absolute", right: 60, top: 145, width: 730, ...fadeUp(f, 15)}}>
      <div style={{background: C.white, border: `1px solid ${C.line}`, borderRadius: 16, padding: 24, boxShadow: "0 28px 70px rgba(45,38,28,.09)"}}>
        <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
          <div style={{fontFamily: serif, fontSize: 26}}>Academy overview</div>
          <div style={{fontSize: 10, color: C.muted}}>THIS MONTH ↗</div>
        </div>
        <div style={{display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 9, marginTop: 20}}>
          <Stat value="842" label="STUDENTS"/><Stat value="26" label="TEACHERS"/><Stat value="94%" label="ATTENDANCE"/><Stat value="EGP" label="PAYMENTS"/>
        </div>
        <div style={{display: "grid", gridTemplateColumns: "1.25fr .75fr", gap: 12, marginTop: 14}}>
          <div style={{border: `1px solid ${C.line}`, borderRadius: 9, padding: 16}}>
            <div style={{fontSize: 11, fontWeight: 700}}>Student activity</div>
            <div style={{height: 145, display: "flex", alignItems: "end", gap: 11, padding: "12px 8px 0"}}>
              {[44, 63, 50, 78, 59, 91, 72, 100, 82, 95, 69, 88].map((h, i) => <div key={i} style={{flex: 1, height: `${h}%`, background: i === 7 ? C.green : "#D8E1DA", borderRadius: "4px 4px 0 0"}} />)}
            </div>
          </div>
          <div style={{border: `1px solid ${C.line}`, borderRadius: 9, padding: 16}}>
            <div style={{fontSize: 11, fontWeight: 700}}>Quick access</div>
            {["Teacher approvals", "Payments", "Support inbox", "Platform settings"].map((t) => <div key={t} style={{padding: "11px 0", borderBottom: `1px solid ${C.line}`, fontSize: 10, color: C.muted}}>{t} <span style={{float: "right", color: C.green}}>↗</span></div>)}
          </div>
        </div>
      </div>
    </div>
  </Frame>;
};

const Closing: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const scale = spring({frame: f, fps, config: {damping: 20, stiffness: 70}});
  return <Frame index="06" title="The next chapter">
    <div style={{position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center"}}>
      <div style={fadeUp(f, 8)}><Label>YOUR ACADEMY. READY FOR WHAT'S NEXT.</Label></div>
      <div style={{fontFamily: serif, fontSize: 100, lineHeight: 1, letterSpacing: -5, marginTop: 25, transform: `scale(${.9 + scale * .1})`, opacity: interpolate(f, [12, 32], [0, 1], {extrapolateRight: "clamp"})}}>Let's build<br/><i style={{color: C.green}}>something great.</i></div>
      <div style={{...fadeUp(f, 52), fontSize: 17, color: C.muted, marginTop: 30}}>One platform. Every part of your academy. Moving forward.</div>
      <div style={{...fadeUp(f, 70), marginTop: 38, background: C.navy, color: "white", padding: "15px 27px", borderRadius: 5, fontSize: 12, letterSpacing: 1.5}}>LET'S GET STARTED ↗</div>
    </div>
  </Frame>;
};

const Scene: React.FC<{component: React.FC}> = ({component: Component}) => (
  <AbsoluteFill>
    <Component />
  </AbsoluteFill>
);

export const AcademyExplainer: React.FC = () => (
  <AbsoluteFill style={{background: C.paper}}>
    <Sequence from={0} durationInFrames={300}><Scene component={Opening}/></Sequence>
    <Sequence from={300} durationInFrames={300}><Scene component={Student}/></Sequence>
    <Sequence from={600} durationInFrames={300}><Scene component={Teacher}/></Sequence>
    <Sequence from={900} durationInFrames={300}><Scene component={AI}/></Sequence>
    <Sequence from={1200} durationInFrames={300}><Scene component={Admin}/></Sequence>
    <Sequence from={1500} durationInFrames={300}><Scene component={Closing}/></Sequence>
  </AbsoluteFill>
);

export const VideoRoot: React.FC = () => (
  <Composition
    id="AcademyExplainer"
    component={AcademyExplainer}
    durationInFrames={1800}
    fps={30}
    width={1920}
    height={1080}
  />
);