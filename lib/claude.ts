import "server-only"
import Anthropic from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"
import type { z } from "zod"

// Seul endroit de l'application qui parle à l'API Claude. Côté serveur
// uniquement : la clé ne quitte jamais ce module.

const MODELE_PAR_DEFAUT = "claude-haiku-5-5"

/** Erreur à renvoyer telle quelle au navigateur : statut HTTP et message en français. */
export class ErreurClaude extends Error {
  constructor(
    readonly statut: number,
    message: string
  ) {
    super(message)
    this.name = "ErreurClaude"
  }
}

let client: Anthropic | null = null

function lireClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ErreurClaude(503, "Claude n'est pas configuré sur ce serveur.")
  }
  client ??= new Anthropic()
  return client
}

interface Demande<S extends z.ZodType> {
  /** Schéma de la sortie structurée, imposé au modèle puis revalidé. */
  schema: S
  systeme: string
  message: string
  /** Délai maximal, tentative de reprise comprise. */
  delaiMs?: number
  maxTokens?: number
  effort?: "low" | "medium" | "high"
}

/**
 * Pose une question à Claude et renvoie sa réponse, conforme au schéma.
 * La sortie est structurée (jamais analysée depuis du texte libre).
 */
export async function demanderAClaude<S extends z.ZodType>({
  schema,
  systeme,
  message,
  delaiMs = 20_000,
  maxTokens = 4_000,
  effort = "low",
}: Demande<S>): Promise<z.infer<S>> {
  const anthropic = lireClient()
  try {
    const reponse = await anthropic.messages.parse(
      {
        model: process.env.ANTHROPIC_MODEL?.trim() || MODELE_PAR_DEFAUT,
        max_tokens: maxTokens,
        system: systeme,
        messages: [{ role: "user", content: message }],
        output_config: { effort, format: zodOutputFormat(schema) },
      },
      { timeout: delaiMs, maxRetries: 1, signal: AbortSignal.timeout(delaiMs) }
    )
    if (reponse.stop_reason === "refusal") {
      throw new ErreurClaude(502, "Claude n'a pas pu traiter cette demande.")
    }
    const sortie = schema.safeParse(reponse.parsed_output)
    if (reponse.stop_reason === "max_tokens" || !sortie.success) {
      throw new ErreurClaude(502, "La réponse de Claude est incomplète. Réessaie.")
    }
    return sortie.data
  } catch (erreur) {
    throw traduire(erreur)
  }
}

function traduire(erreur: unknown): ErreurClaude {
  if (erreur instanceof ErreurClaude) return erreur
  if (
    erreur instanceof Anthropic.APIConnectionTimeoutError ||
    erreur instanceof Anthropic.APIUserAbortError ||
    (erreur instanceof Error && (erreur.name === "TimeoutError" || erreur.name === "AbortError"))
  ) {
    return new ErreurClaude(504, "Claude met trop de temps à répondre.")
  }
  if (erreur instanceof Anthropic.RateLimitError) {
    return new ErreurClaude(503, "Claude est très sollicité. Réessaie dans une minute.")
  }
  if (erreur instanceof Anthropic.APIError) {
    // Clé invalide, modèle inconnu, panne côté API… Le détail reste dans les journaux.
    console.error("Appel à Claude refusé :", erreur.status, erreur.message)
    return new ErreurClaude(502, "Claude est indisponible pour le moment.")
  }
  console.error("Appel à Claude impossible :", erreur)
  return new ErreurClaude(502, "Claude est indisponible pour le moment.")
}
