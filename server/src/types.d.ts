export {};

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name?: string | null; role: string };
      io?: import("socket.io").Server | null;
    }
  }

  namespace SocketIO {
    interface Socket {
      user?: { id: string; email: string; name?: string | null; role: string };
    }
  }
}

