FROM grafana/loki:3.7.0

COPY src/infrastructure/monitoring/loki/loki.yml /etc/loki/loki.yml

CMD ["-config.file=/etc/loki/loki.yml"]
