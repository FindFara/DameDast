using DameDast.Application.Features.Administration;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DameDast.Web.Areas.Introduction.Controllers;

[Area("Introduction")]
[AllowAnonymous]
[Route("intro")]
public sealed class HomeController(ISender sender) : Controller
{
    [HttpGet("")]
    [HttpGet("/about")]
    public async Task<IActionResult> Index(CancellationToken cancellationToken)
    {
        await sender.Send(new TrackPageViewCommand("introduction"), cancellationToken);
        return View("~/Areas/Introduction/Views/Home/Index.cshtml");
    }
}
