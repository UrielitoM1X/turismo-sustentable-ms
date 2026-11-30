### Requisitos
- Docker
- WSL

### Ejecucion
1. Copiar el .env.example en un nuevo archivo llamado .env
2. Para ejecutar solo usar el comando: 'docker compose up -d --build'
3. Para detener el contenedor (cuando se termine de usar): 'docker compose down'
4. Para borrarlos completamente: 'docker compose down -v'

Para detener completamente: docker compose -f docker-compose.yml -f docker-compose.tunnel.yml rm -sf cloudflared \
  && rm -f docker-compose.tunnel.yml gateway/nginx.tunnel.conf

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Admin | `admin@turismosustentable.mx` | `AdminTS2026!` |
| Proveedor | `proveedor@turismosustentable.mx` | `ProveedorTS2026!` |
| Turista | `turista@turismosustentable.mx` | `TuristaTS2026!` |