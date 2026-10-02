import { useMemo } from "react"
import ReactFlow, { Background, type Edge, type Node } from "reactflow"
import "reactflow/dist/style.css"

const nodeStyle = {
  border: "1px solid var(--border)",
  borderRadius: 10,
  padding: "10px 16px",
  background: "var(--card)",
  color: "var(--foreground)",
  fontSize: 13,
  fontWeight: 500,
}

const nodes: Node[] = [
  { id: "participant", position: { x: 0, y: 80 }, data: { label: "Participants generate verified skill signal" }, style: nodeStyle },
  { id: "organizer", position: { x: 320, y: 80 }, data: { label: "Organizers aggregate events + talent" }, style: nodeStyle },
  { id: "recruiter", position: { x: 640, y: 0 }, data: { label: "Recruiters pay for hiring access" }, style: nodeStyle },
  { id: "investor", position: { x: 640, y: 160 }, data: { label: "Investors/sponsors pay for visibility & deal flow" }, style: nodeStyle },
]

// reactflow's default edge stroke is a fixed gray; use a theme token so the
// edges stay legible in dark mode too.
const edgeStyle = { stroke: "var(--muted-foreground)", strokeWidth: 1.5 }

const edges: Edge[] = [
  { id: "p-o", source: "participant", target: "organizer", animated: true, style: edgeStyle },
  { id: "o-r", source: "organizer", target: "recruiter", animated: true, style: edgeStyle },
  { id: "o-i", source: "organizer", target: "investor", animated: true, style: edgeStyle },
]

// See docs/Page Specs - Common.md ("About / how it works"). The diagram is
// the same mechanism laid out in docs/Product Idea.md — one spine, not four
// separate apps.
export function About() {
  const flowNodes = useMemo(() => nodes, [])
  const flowEdges = useMemo(() => edges, [])

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">How Hyfe works</h1>
      <p className="text-muted-foreground mt-4 leading-relaxed">
        Hackathons are common at well-networked colleges and rare in tier-3/4/5 cities — not
        because the talent isn't there, but because there's no local organizing culture, no
        sponsor access, and no visibility to recruiters or investors who don't already know
        where to look.
      </p>
      <p className="text-muted-foreground mt-4 leading-relaxed">
        MLH's Fellowship program already proves a version of this mechanism works: sponsors pay
        for pre-screened talent access from MLH's own community. But it's walled to MLH's own
        network. Hyfe opens
        the same mechanism beyond the wall — one spine of verified data, not four disconnected
        apps.
      </p>

      <div className="mt-10 h-72 rounded-lg border border-border">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          fitView
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          panOnDrag={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={16} color="var(--border)" />
        </ReactFlow>
      </div>
    </div>
  )
}
