import { useEffect, useRef } from "react";
import THEME from "../theme";

/**
 * Physics-based 2D advection-diffusion plume simulation.
 * Core model: Gaussian line-source solution with downstream advection.
 *   ΔT(x,y,t) = ΔT0 * exp(-((y - y_c)^2)/(4*K_y*t_eff)) * exp(-(x/(u*tau_mix)))
 * where t_eff = max(x/u, 1s) and y_c tracks weak buoyant rise with distance.
 */
export default function PlumeCanvas({ power, dischargeTemp, currentSpeed, ambientTemp, depth }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = (canvas.width = 720);
    const H = (canvas.height = 420);
    let frame = 0;
    const qThermalW = power * 1e6 * 0.9; // W
    const rhoCp = 4.1e6; // J/m^3/C (seawater approximation)
    const u = Math.max(currentSpeed, 0.01); // m/s
    const dischargeArea = 0.75; // m^2 representative manifold area
    const volumeFlux = Math.max(0.1, qThermalW / (rhoCp * Math.max(dischargeTemp, 0.1)));
    const nozzleVelocity = Math.max(0.1, volumeFlux / dischargeArea);
    const xScaleM = 2.0; // pixels -> meters
    const yScaleM = 1.6;

    // Horizontal/vertical effective eddy diffusivities (m^2/s)
    const kx = 0.08 + 0.6 * u;
    const ky = 0.03 + 0.35 * u;
    const tauMix = Math.max(25, depth * 2.5); // s
    const buoyancyFactor = Math.min(0.45, (dischargeTemp / Math.max(depth, 1)) * 0.7);
    const podX = 110;
    const podY = H * 0.6;
    const domainXMaxM = (W - podX - 30) * xScaleM;

    const draw = () => {
      frame++;
      ctx.fillStyle = "#0a0e17";
      ctx.fillRect(0, 0, W, H);

      // ── Water background gradient ──
      for (let y = 0; y < H; y += 2) {
        const alpha = 0.02 + (y / H) * 0.06;
        ctx.fillStyle = `rgba(14,165,233,${alpha})`;
        ctx.fillRect(0, y, W, 2);
      }

      // ── Flow lines (directional field visualization) ──
      ctx.strokeStyle = "rgba(14,165,233,0.08)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 15; i++) {
        const y = 30 + i * 25;
        ctx.beginPath();
        for (let x = 0; x < W; x += 3) {
          const offset = Math.sin((x + frame * u * 120 + i * 48) * 0.018) * 3;
          if (x === 0) ctx.moveTo(x, y + offset);
          else ctx.lineTo(x, y + offset);
        }
        ctx.stroke();
      }

      // ── Data center pod ──
      const podW = 60;
      const podH = 25;

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = THEME.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(podX - podW / 2, podY - podH / 2, podW, podH, 8);
      ctx.fill();
      ctx.stroke();

      // Pod glow
      const podGlow = ctx.createRadialGradient(podX, podY, 5, podX, podY, 40);
      podGlow.addColorStop(0, "rgba(14,165,233,0.3)");
      podGlow.addColorStop(1, "rgba(14,165,233,0)");
      ctx.fillStyle = podGlow;
      ctx.fillRect(podX - 40, podY - 40, 80, 80);

      // ── Thermal field from advection-diffusion equation ──
      const stepX = 5;
      const stepY = 5;
      const plumeOriginX = podX + podW / 2;
      const tWave = frame / 60;
      let thresholdDistances = { epa03: null, ccme1: null, ca22: null };

      for (let px = plumeOriginX; px < W - 18; px += stepX) {
        const xM = (px - plumeOriginX) * xScaleM;
        const travelTime = Math.max(1, xM / u);
        const centerRiseM = buoyancyFactor * Math.log1p(xM);
        const centerY = podY - centerRiseM / yScaleM + Math.sin((xM * 0.02) + tWave) * 0.8;
        const sigmaYM = Math.sqrt(2 * ky * travelTime) + 1.2;
        const centerlineCooling = Math.exp(-xM / (u * tauMix));

        const centerlineDelta = dischargeTemp * centerlineCooling;
        if (thresholdDistances.epa03 === null && centerlineDelta <= 0.3) thresholdDistances.epa03 = xM;
        if (thresholdDistances.ccme1 === null && centerlineDelta <= 1.0) thresholdDistances.ccme1 = xM;
        if (thresholdDistances.ca22 === null && centerlineDelta <= 2.2) thresholdDistances.ca22 = xM;

        for (let py = 18; py < H - 22; py += stepY) {
          const yM = (py - centerY) * yScaleM;
          const gaussianY = Math.exp(-(yM * yM) / (4 * Math.max(ky * travelTime, 1)));
          const longitudinalDiffusion = 1 / Math.sqrt(4 * Math.PI * Math.max(kx * travelTime, 1));
          const deltaT = dischargeTemp * gaussianY * centerlineCooling * longitudinalDiffusion * 8.5;
          if (deltaT < 0.03) continue;

          const hot = Math.min(1, deltaT / Math.max(dischargeTemp, 0.1));
          const r = Math.round(14 + hot * 225);
          const g = Math.round(165 - hot * 100);
          const b = Math.round(233 - hot * 180);
          const a = Math.min(0.34, 0.04 + hot * 0.26);
          ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
          ctx.fillRect(px, py, stepX + 1, stepY + 1);
        }
      }

      // ── Regulatory threshold lines ──
      const thresholds = [
        { key: "ccme1", label: "1.0C CCME", color: THEME.accent },
        { key: "epa03", label: "0.3C EPA/WA/OR", color: THEME.success },
        { key: "ca22", label: "2.2C CA", color: THEME.warning },
      ];

      thresholds.forEach((t) => {
        const distM = thresholdDistances[t.key];
        if (distM && distM > 0 && distM < domainXMaxM) {
          const x = plumeOriginX + distM / xScaleM;
          ctx.strokeStyle = t.color;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x, 30);
          ctx.lineTo(x, H - 20);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = t.color;
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(t.label, x, 24);
          ctx.fillText(`${Math.round(distM)}m`, x, H - 8);
        }
      });

      // ── Info labels ──
      ctx.fillStyle = THEME.textMuted;
      ctx.font = "11px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Power: ${power} MW`, 12, 18);
      ctx.fillText(`DeltaT discharge: +${dischargeTemp}C`, 12, 32);
      ctx.fillText(`Current: ${currentSpeed} m/s`, 12, 46);
      ctx.fillText(`Ambient: ${ambientTemp}C`, 12, 60);
      ctx.fillText(`Volume flux: ${volumeFlux.toFixed(2)} m3/s`, 12, 74);
      ctx.fillText(`Nozzle velocity: ${nozzleVelocity.toFixed(2)} m/s`, 12, 88);

      // Pod label
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DC", podX, podY + 3);

      // ── Seabed ──
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < W; x += 3) {
        const y = H - 8 + Math.sin(x * 0.05) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [power, dischargeTemp, currentSpeed, ambientTemp, depth]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "100%",
        height: 420,
        borderRadius: 8,
        border: `1px solid ${THEME.border}`,
      }}
    />
  );
}
