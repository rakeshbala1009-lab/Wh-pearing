const express = require("express");
const pino = require("pino");
const {
  default: makeWASocket,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  delay
} = require("@whiskeysockets/baileys");

const app = express();

app.get("/pair", async (req, res) => {
  let number = req.query.number;

  if (!number) {
    return res.send({ error: "Number required" });
  }

  // clean number
  number = number.replace(/[^0-9]/g, "");

  if (number.length < 10) {
    return res.send({ error: "Invalid number" });
  }

  try {
    const { state } = await useMultiFileAuthState("./temp");

    const sock = makeWASocket({
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(
          state.keys,
          pino({ level: "silent" })
        ),
      },
      printQRInTerminal: false,
      logger: pino({ level: "silent" }),
    });

    // generate pairing code
    if (!sock.authState.creds.registered) {
      await delay(1500);

      const code = await sock.requestPairingCode(number);

      return res.send({
        pairing_code: code
      });
    }

  } catch (err) {
    console.log(err);
    res.send({ error: "Failed to generate code" });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
