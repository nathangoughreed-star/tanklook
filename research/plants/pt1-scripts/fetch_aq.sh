while read key slug; do
  curl -sL -m 30 -A "Mozilla/5.0 (research script)" -o aq/$key.html -w "$key $slug %{http_code} %{size_download} %{url_effective}\n" "https://www.aquasabi.de/$slug"; sleep 1.5
done <<LIST
anubias Anubias-barteri-var-nana_1
fern Microsorum-pteropus_1
moss Taxiphyllum-barbieri-Java-moss
ozelot Echinodorus-Ozelot_1
sagittaria Sagittaria-subulata_1
lotus Nymphaea-lotus_1
anacharis Egeria-densa_1
ludwigia Ludwigia-repens_1
redroot Phyllanthus-fluitans_1
hornwort Ceratophyllum-demersum_1
grass Vallisneria-spiralis_1
crypt Cryptocoryne-wendtii-Green_1
balansae Cryptocoryne-crispatula-var-balansae_1
stem Hygrophila-polysperma_1
rotala Rotala-rotundifolia_1
stemred Alternanthera-reineckii-Mini_1
carpet Hemianthus-callitrichoides-Cuba_1
hairgrass Eleocharis-acicularis_1
frogbit Limnobium-laevigatum_1
lettuce Pistia-stratiotes_1
salvinia Salvinia-natans_1
marimo Aegagropila-linnaei_1
sword Echinodorus-bleheri_1
buce Bucephalandra-sp-Kedagang_1
LIST
