import { Controller, Delete, Get, Post, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { Request, Response } from 'express';
import { OutilsMusee } from './outils-musee';
import { creerServeurMcp } from './serveur-mcp';

/**
 * Point d'entrée MCP : POST /api/mcp (transport Streamable HTTP, sans session).
 * Sous /api pour passer par le proxy nginx en production.
 */
@ApiExcludeController()
@Controller('mcp')
export class McpController {
  constructor(private readonly outils: OutilsMusee) {}

  @Post()
  async traiter(@Req() requete: Request, @Res() reponse: Response): Promise<void> {
    const serveur = creerServeurMcp(this.outils, {
      authorization: requete.headers.authorization,
    });
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    reponse.on('close', () => {
      void transport.close();
      void serveur.close();
    });
    await serveur.connect(transport);
    await transport.handleRequest(requete, reponse, requete.body);
  }

  /** Sans session, il n'y a ni flux SSE à ouvrir (GET) ni session à fermer (DELETE). */
  @Get()
  ouvrirFlux(@Res() reponse: Response): void {
    refuser(reponse);
  }

  @Delete()
  fermerSession(@Res() reponse: Response): void {
    refuser(reponse);
  }
}

function refuser(reponse: Response): void {
  reponse
    .status(405)
    .set('Allow', 'POST')
    .json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Méthode non autorisée : utilisez POST' },
      id: null,
    });
}
