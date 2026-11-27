FROM python:3.12-alpine

WORKDIR /app
COPY server.py index.html privacidade.html ./

ENV PORT=8000 PYTHONUNBUFFERED=1
EXPOSE 8000
USER nobody

# 127.0.0.1, nunca localhost: no Alpine localhost resolve para ::1 primeiro
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8000/health || exit 1

CMD ["python", "-I", "server.py"]
