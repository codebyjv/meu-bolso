import { describe, expect, it } from "vitest";
import { parseOFX } from "@/lib/ofx";

// Amostra OFX 1.x (SGML): as tags <STMTTRN> não têm fechamento.
const OFX_1X = `OFXHEADER:100
DATA:OFXSGML
VERSION:102

<OFX>
<SIGNONMSGSRSV1>
<SONRS>
<STATUS><CODE>0<SEVERITY>INFO</STATUS>
<DTSERVER>20240120120000[-3:BRT]
<LANGUAGE>POR
</SONRS>
</SIGNONMSGSRSV1>
<BANKMSGSRSV1>
<STMTTRNRS>
<TRNUID>1
<STATUS><CODE>0<SEVERITY>INFO</STATUS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>001
<ACCTID>12345-6
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20240101
<DTEND>20240131
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20240105120000[-3:BRT]
<TRNAMT>-150.00
<FITID>TX0001
<MEMO>Padaria São João
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20240110
<TRNAMT>2500.00
<FITID>TX0002
<NAME>Salário
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20240115120000.000[-3:BRT]
<TRNAMT>-45.90
<FITID>TX0003
<NAME>Farmácia Central
<MEMO>Compra farmácia
</BANKTRANLIST>
<LEDGERBAL><BALAMT>2304.10<DTASOF>20240131</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

describe("parseOFX", () => {
  it("lê as 3 transações de um arquivo OFX 1.x sem fechar <STMTTRN>", () => {
    const result = parseOFX(OFX_1X);

    expect(result.errors).toEqual([]);
    expect(result.skipped).toBe(0);
    expect(result.transactions).toHaveLength(3);
  });

  it("converte datas, valores e descrições (MEMO com fallback para NAME)", () => {
    const [debit, credit, negative] = parseOFX(OFX_1X).transactions;

    expect(debit).toEqual({
      date: "2024-01-05",
      amountCents: -15000,
      description: "Padaria São João",
      externalId: "ofx:TX0001",
    });

    // Sem MEMO, usa NAME.
    expect(credit).toEqual({
      date: "2024-01-10",
      amountCents: 250000,
      description: "Salário",
      externalId: "ofx:TX0002",
    });

    // Com MEMO e NAME, MEMO tem preferência.
    expect(negative).toEqual({
      date: "2024-01-15",
      amountCents: -4590,
      description: "Compra farmácia",
      externalId: "ofx:TX0003",
    });
  });

  it("monta o externalId a partir do FITID", () => {
    const result = parseOFX(OFX_1X);

    expect(result.transactions[0]?.externalId).toBe("ofx:TX0001");
    expect(result.transactions[1]?.externalId).toBe("ofx:TX0002");
    expect(result.transactions[2]?.externalId).toBe("ofx:TX0003");
  });

  it("lê OFX 2.x em XML com tags fechadas", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OFX>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <STMTRS>
        <BANKTRANLIST>
          <STMTTRN>
            <DTPOSTED>20240201</DTPOSTED>
            <TRNAMT>10.50</TRNAMT>
            <NAME>Loja &amp; Cia</NAME>
            <FITID>XML1</FITID>
          </STMTTRN>
        </BANKTRANLIST>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>`;

    const result = parseOFX(xml);

    expect(result.errors).toEqual([]);
    expect(result.transactions).toHaveLength(1);
    expect(result.transactions[0]).toEqual({
      date: "2024-02-01",
      amountCents: 1050,
      description: "Loja & Cia",
      externalId: "ofx:XML1",
    });
  });

  it("conta e reporta blocos malformados em vez de lançar exceção", () => {
    const malformed = `<OFX>
<BANKTRANLIST>
<STMTTRN>
<DTPOSTED>20240105
<FITID>BAD1
<MEMO>Sem valor
</STMTTRN>
<STMTTRN>
<TRNAMT>10.00
<FITID>BAD2
<MEMO>Sem data
</STMTTRN>
</BANKTRANLIST>
</OFX>`;

    const result = parseOFX(malformed);

    expect(result.transactions).toEqual([]);
    expect(result.skipped).toBe(2);
    expect(result.errors).toHaveLength(2);
    expect(result.errors.some((error) => error.includes("sem valor"))).toBe(true);
    expect(result.errors.some((error) => error.includes("sem data"))).toBe(true);
    expect(result.errors.every((error) => /linha \d+/.test(error))).toBe(true);
  });

  it("não lança exceção com entrada que não é OFX", () => {
    const result = parseOFX("isto não é um arquivo OFX");

    expect(result.transactions).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("retorna erro para conteúdo vazio", () => {
    const result = parseOFX("");

    expect(result.transactions).toEqual([]);
    expect(result.errors).toEqual(["Arquivo OFX vazio"]);
  });
});
