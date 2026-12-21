import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from "remotion";

const BG = "#0b0e11";
const CARD = "#151a21";
const LINE = "#232b36";
const TXT = "#eaecef";
const MUT = "#9aa7b4";
const YEL = "#f0b90b";
const GRN = "#0ecb81";
const RED = "#f6465d";
const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = "ui-monospace, Menlo, monospace";

const fade = (frame: number, start: number, dur = 18) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

const Rise: React.FC<{ delay?: number; children: React.ReactNode }> = ({ delay = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 200 } });
  return (
    <div style={{ opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>{children}</div>
  );
};

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: BG, color: TXT, fontFamily: FONT, padding: 90 }}>
    {children}
  </AbsoluteFill>
);

const Kicker: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ color: YEL, fontSize: 30, fontWeight: 700, letterSpacing: 4, textTransform: "uppercase" }}>
    {children}
  </div>
);

const Title: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.12, marginTop: 18 }}>{children}</div>
);

const Body: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 36, color: MUT, lineHeight: 1.55, marginTop: 26, maxWidth: 1500 }}>{children}</div>
);

const Box: React.FC<{ title: string; body: string; accent?: string }> = ({ title, body, accent = YEL }) => (
  <div
    style={{
      background: CARD,
      border: `2px solid ${LINE}`,
      borderTop: `6px solid ${accent}`,
      borderRadius: 18,
      padding: "30px 34px",
      width: 500,
    }}
  >
    <div style={{ fontSize: 36, fontWeight: 800 }}>{title}</div>
    <div style={{ fontSize: 27, color: MUT, lineHeight: 1.5, marginTop: 12 }}>{body}</div>
  </div>
);

const Arrow: React.FC = () => (
  <div style={{ fontSize: 60, color: YEL, alignSelf: "center", padding: "0 18px" }}>→</div>
);

// Scene 1 — problem (0–10s)
const SceneProblem: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Shell>
      <Rise>
        <Kicker>BNB Chain Privacy Hackathon · Privacy Pools track</Kicker>
      </Rise>
      <Rise delay={10}>
        <Title>
          Your salary should not be
          <br />
          <span style={{ color: YEL }}>public by default.</span>
        </Title>
      </Rise>
      <Rise delay={24}>
        <Body>
          On a public chain, every payroll transfer is permanent and searchable. Anyone can see who got
          paid, how much, and follow the money forever. Employers avoid on-chain payroll for exactly this
          reason — and employees lose financial privacy the moment they are paid in crypto.
        </Body>
      </Rise>
      <div style={{ marginTop: 60, opacity: fade(frame, 45) }}>
        <div
          style={{
            background: CARD, border: `1px solid ${LINE}`, borderRadius: 16, padding: "26px 32px",
            fontFamily: MONO, fontSize: 28, color: MUT, width: 1500,
          }}
        >
          <span style={{ color: RED }}>public ledger:</span> 0xCompany → 0xEmployee · 2,400 USDT · “March salary”
          <br />
          <span style={{ color: RED }}>everyone sees:</span> employer, employee, amount, timing — forever.
        </div>
      </div>
    </Shell>
  );
};

// Scene 2 — product intro (10–20s)
const SceneIntro: React.FC = () => (
  <Shell>
    <Rise>
      <Kicker>VeilPay</Kicker>
    </Rise>
    <Rise delay={8}>
      <Title>
        Private payroll notes
        <br />
        on <span style={{ color: YEL }}>BNB Chain</span>
      </Title>
    </Rise>
    <Rise delay={22}>
      <Body>
        VeilPay is a fixed-denomination private payment pool. An employer deposits payroll notes; each
        employee receives a note secret off-chain — like a payslip code — and withdraws to any fresh
        address with a zero-knowledge proof. The deposit and the payout cannot be linked on-chain.
      </Body>
    </Rise>
  </Shell>
);

// Scene 3 — how it works (20–40s)
const SceneHow: React.FC = () => (
  <Shell>
    <Rise>
      <Kicker>How it works</Kicker>
    </Rise>
    <Rise delay={8}>
      <Title>Deposit → note → proof → payout</Title>
    </Rise>
    <div style={{ display: "flex", marginTop: 70 }}>
      <Rise delay={18}>
        <Box title="1 · Deposit" accent={YEL} body="Employer deposits a fixed amount with a Poseidon commitment. On-chain, only the commitment hash appears — no employee address, no salary amount." />
      </Rise>
      <Arrow />
      <Rise delay={32}>
        <Box title="2 · Note slip" accent={GRN} body="Employee receives the note secret (nullifier + secret) off-chain. It is the only key to the funds — and doubles as a selective-disclosure proof for auditors." />
      </Rise>
      <Arrow />
      <Rise delay={46}>
        <Box title="3 · ZK withdraw" accent={YEL} body="Employee proves in zero knowledge that their note is in the Merkle tree and withdraws to a fresh address. A nullifier hash prevents double-spending." />
      </Rise>
    </div>
    <Rise delay={66}>
      <Body>
        Circuit: Groth16 over BN254 · Poseidon Merkle tree, depth 20 · 11,333 constraints · proof generated
        entirely in the employee's browser.
      </Body>
    </Rise>
  </Shell>
);

// Scene 4 — demo screenshot (40–55s)
const SceneDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 450], [1.04, 1.0]);
  return (
    <Shell>
      <Rise>
        <Kicker>Live demo</Kicker>
      </Rise>
      <Rise delay={8}>
        <Title>Three steps, in the browser</Title>
      </Rise>
      <div style={{ display: "flex", gap: 50, marginTop: 44, alignItems: "flex-start" }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <Img src={staticFile("demo.png")} style={{ width: 760, borderRadius: 16, border: `1px solid ${LINE}` }} />
        </div>
        <div style={{ flex: 1 }}>
          <Rise delay={20}>
            <Body>Connect a BSC testnet wallet, deposit a payroll note, hand the slip to the employee.</Body>
          </Rise>
          <Rise delay={40}>
            <Body>The employee pastes the slip, picks a fresh payout address, and the page rebuilds the
            Merkle tree from on-chain events and proves locally — the secret never leaves the browser.</Body>
          </Rise>
          <Rise delay={64}>
            <Body>
              End-to-end verified: deposits land as leaves, the local root matches the on-chain root,
              withdrawal pays the fresh address, and a double-spend attempt reverts.
            </Body>
          </Rise>
        </div>
      </div>
    </Shell>
  );
};

// Scene 5 — privacy model honesty (55–67s)
const ScenePrivacy: React.FC = () => (
  <Shell>
    <Rise>
      <Kicker>Privacy model — stated honestly</Kicker>
    </Rise>
    <div style={{ display: "flex", gap: 36, marginTop: 60 }}>
      <Rise delay={14}>
        <Box title="What stays private" accent={GRN} body="Which deposit a withdrawal spends; the link between employer deposit and employee payout address; salary amounts beyond the fixed denomination." />
      </Rise>
      <Rise delay={28}>
        <Box title="What is public" accent={YEL} body="That a deposit and a withdrawal happened, their timing, and the denomination. Privacy grows with the anonymity set — more notes, stronger unlinkability." />
      </Rise>
      <Rise delay={42}>
        <Box title="Selective disclosure" accent={GRN} body="An employee can reveal their note slip to an auditor or tax authority to prove a payment was theirs — privacy with an accountable exit." />
      </Rise>
    </div>
    <Rise delay={62}>
      <Body>
        Trust assumptions are documented in the README: Groth16 needs a setup ceremony (this demo uses a
        local one; production needs a multi-party ceremony), and timing correlation is out of scope.
      </Body>
    </Rise>
  </Shell>
);

// Scene 6 — closing (67–75s)
const SceneClose: React.FC = () => (
  <Shell>
    <div style={{ marginTop: 140 }}>
      <Rise>
        <Kicker>VeilPay</Kicker>
      </Rise>
      <Rise delay={10}>
        <Title>
          Payroll privacy,
          <br />
          <span style={{ color: YEL }}>proven in zero knowledge.</span>
        </Title>
      </Rise>
      <Rise delay={26}>
        <Body>
          Private payments for payroll, remittances, merchant checkout and agent payments — built for the
          BNB Chain Privacy Hackathon, Privacy Pools track. Code, circuit, contracts and demo are in the
          submission repository.
        </Body>
      </Rise>
    </div>
  </Shell>
);

export const VeilPayPitch: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Sequence from={0} durationInFrames={300}><SceneProblem /></Sequence>
    <Sequence from={300} durationInFrames={300}><SceneIntro /></Sequence>
    <Sequence from={600} durationInFrames={600}><SceneHow /></Sequence>
    <Sequence from={1200} durationInFrames={450}><SceneDemo /></Sequence>
    <Sequence from={1650} durationInFrames={360}><ScenePrivacy /></Sequence>
    <Sequence from={2010} durationInFrames={240}><SceneClose /></Sequence>
  </AbsoluteFill>
);
