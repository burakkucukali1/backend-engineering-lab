FROM prom/prometheus:v3.9.1

COPY src/infrastructure/monitoring/prometheus/prometheus.yml /etc/prometheus/prometheus.yml

CMD ["--config.file=/etc/prometheus/prometheus.yml", "--storage.tsdb.path=/prometheus"]